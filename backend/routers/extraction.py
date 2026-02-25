from fastapi import APIRouter, Request
from models.schemas import ExtractRequest
from dependencies import get_token
from supabase_client import get_supabase_with_token
from services.ai_extraction import extract_document

router = APIRouter(tags=["extraction"])


@router.post("/api/extract-document")
async def extract_doc(body: ExtractRequest, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    try:
        data = await extract_document(
            document_id=body.documentId,
            file_url=body.fileUrl,
            doc_type=body.docType,
            supabase_client=sb,
        )
        return {"success": True, "data": data}
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"success": False, "error": str(e)}
