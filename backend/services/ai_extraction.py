"""AI document extraction service — replaces the Supabase Deno Edge Function
(supabase/functions/extract-document/index.ts).

Flow:
1. Download file from Supabase Storage
2. Convert to base64
3. Send to Gemini 2.5 Flash with extraction prompt
4. Parse JSON response
5. Convert currency amounts to INR
6. Return structured result
"""

import base64
import json
import re
import httpx

from config import get_settings
from services.currency import convert_to_inr, EXCHANGE_RATES


def _extract_json_from_response(text: str) -> dict:
    """Extract a JSON object from an AI response that may contain markdown fences."""
    # Remove markdown code fences
    cleaned = re.sub(r"```json\s*", "", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"```\s*", "", cleaned).strip()

    # Find the JSON object/array boundaries
    json_start = -1
    for i, ch in enumerate(cleaned):
        if ch in ("{", "["):
            json_start = i
            break

    if json_start == -1:
        raise ValueError("No JSON object found in AI response")

    bracket = "]" if cleaned[json_start] == "[" else "}"
    json_end = cleaned.rfind(bracket)
    if json_end == -1:
        raise ValueError("No closing bracket found in AI response")

    candidate = cleaned[json_start : json_end + 1]

    try:
        return json.loads(candidate)
    except json.JSONDecodeError:
        # Try fixing trailing commas and control chars
        candidate = re.sub(r",\s*}", "}", candidate)
        candidate = re.sub(r",\s*]", "]", candidate)
        candidate = re.sub(r"[\x00-\x1f\x7f]", "", candidate)
        return json.loads(candidate)


AUTO_DETECT_PROMPT = """You are a document data extraction AI. First, determine if this document is an INVOICE/BILL/RECEIPT or a CONTRACT/AGREEMENT.

Then extract the relevant fields based on the document type.

CRITICAL CURRENCY RULES:
- Identify the currency used in the document (USD, EUR, GBP, AED, INR, etc.)
- Return the "detected_currency" field with the ISO currency code
- Return all monetary amounts as RAW NUMBERS in their ORIGINAL currency (do NOT convert)

Return ONLY a valid JSON object with these exact fields (no markdown, no explanation, no extra text):

If it's an invoice/bill/receipt:
{
  "detected_type": "invoice",
  "invoice_number": "string",
  "invoice_date": "YYYY-MM-DD",
  "due_date": "YYYY-MM-DD",
  "total_amount": number,
  "tax_amount": number,
  "detected_currency": "USD",
  "summary_text": "brief summary",
  "items": [
    {
      "description": "item description or name",
      "amount": number
    }
  ]
}

If it's a contract/agreement:
{
  "detected_type": "contract",
  "parties": "string listing all parties",
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "payment_terms": "string describing payment terms",
  "detected_currency": "INR",
  "summary_text": "brief summary"
}"""


async def extract_document(
    document_id: str,
    file_url: str,
    doc_type: str,
    supabase_client,
) -> dict:
    """Download a document from Supabase Storage, send it to Gemini for AI
    extraction, convert currencies, and return the structured result.

    Args:
        document_id: The document's DB id (for logging)
        file_url:    Path inside the 'documents' storage bucket
        doc_type:    'invoice' or 'contract' (fallback if AI can't detect)
        supabase_client: An authenticated Supabase client

    Returns:
        Dict with extraction results

    Raises:
        Exception on any failure
    """
    settings = get_settings()

    # 1. Download file from Supabase Storage
    file_bytes = supabase_client.storage.from_("documents").download(file_url)
    if not file_bytes:
        raise Exception(f"Failed to download file: {file_url}")

    # 2. Base64 encode
    b64_data = base64.b64encode(file_bytes).decode("utf-8")

    # Guess content type
    lower_url = file_url.lower()
    if lower_url.endswith(".pdf"):
        content_type = "application/pdf"
    elif lower_url.endswith((".jpg", ".jpeg")):
        content_type = "image/jpeg"
    elif lower_url.endswith(".png"):
        content_type = "image/png"
    elif lower_url.endswith(".webp"):
        content_type = "image/webp"
    else:
        content_type = "application/pdf"

    # 3. Call Gemini 2.0 Flash
    gemini_url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash:generateContent?key={settings.gemini_api_key}"
    )

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": AUTO_DETECT_PROMPT},
                    {"inline_data": {"mime_type": content_type, "data": b64_data}},
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.1,
            "maxOutputTokens": 4096,
            "responseMimeType": "application/json",
        },
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(gemini_url, json=payload)
        if resp.status_code != 200:
            raise Exception(f"Gemini API error: {resp.status_code} - {resp.text}")
        gemini_data = resp.json()

    raw_text = ""
    try:
        raw_text = gemini_data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError):
        raise Exception("Unexpected Gemini response structure")

    # 4. Parse JSON
    try:
        extracted = _extract_json_from_response(raw_text)
    except (json.JSONDecodeError, ValueError) as e:
        raise Exception(f"Failed to parse AI response as JSON: {e}")

    # 5. Resolve type
    detected_type = extracted.get("detected_type", doc_type)
    extracted["detected_type"] = detected_type

    # 6. Convert monetary amounts to INR
    detected_currency = extracted.get("detected_currency", "INR")

    if detected_type == "invoice":
        if extracted.get("total_amount") is not None:
            extracted["total_amount_original"] = extracted["total_amount"]
            extracted["total_amount"] = convert_to_inr(
                float(extracted["total_amount"]), detected_currency
            )
        if extracted.get("tax_amount") is not None:
            extracted["tax_amount_original"] = extracted["tax_amount"]
            extracted["tax_amount"] = convert_to_inr(
                float(extracted["tax_amount"]), detected_currency
            )
        if extracted.get("items"):
            for item in extracted["items"]:
                if item.get("amount") is not None:
                    item["amount_original"] = item["amount"]
                    item["amount"] = convert_to_inr(
                        float(item["amount"]), detected_currency
                    )

    if detected_currency.upper() != "INR":
        rate = EXCHANGE_RATES.get(detected_currency.upper(), 1)
        extracted["summary_text"] = (
            f"[Converted from {detected_currency} to INR @ 1 {detected_currency} = ₹{rate}] "
            + (extracted.get("summary_text") or "")
        )

    return extracted
