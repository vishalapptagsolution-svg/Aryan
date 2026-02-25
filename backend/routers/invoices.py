from fastapi import APIRouter, Request, HTTPException
from models.schemas import InvoiceCreate, PaymentStatusUpdate
from dependencies import get_token
from supabase_client import get_supabase_with_token

router = APIRouter(prefix="/api/invoices", tags=["invoices"])


@router.get("")
async def list_invoices(request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = (
        sb.table("invoice_data")
        .select("*, vendors(*), documents(*)")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("")
async def create_invoice(body: InvoiceCreate, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = (
        sb.table("invoice_data")
        .insert(body.model_dump())
        .execute()
    )
    return result.data[0] if result.data else result.data


@router.delete("/{invoice_id}")
async def delete_invoice(
    invoice_id: str,
    request: Request,
    document_id: str = "",
    file_url: str = "",
):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    # Delete invoice data first (foreign key dependency)
    sb.table("invoice_data").delete().eq("id", invoice_id).execute()

    # Delete file from storage
    if file_url:
        sb.storage.from_("documents").remove([file_url])

    # Delete document record
    if document_id:
        sb.table("documents").delete().eq("id", document_id).execute()

    return {"ok": True}


@router.patch("/{invoice_id}/status")
async def update_invoice_status(invoice_id: str, body: PaymentStatusUpdate, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    sb.table("invoice_data").update({"payment_status": body.payment_status}).eq("id", invoice_id).execute()
    return {"ok": True}
