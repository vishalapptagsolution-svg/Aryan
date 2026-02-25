from fastapi import APIRouter, Depends, Request, UploadFile, File, Form, HTTPException
from models.schemas import StatusUpdate, DocumentDeleteRequest
from dependencies import get_token
from supabase_client import get_supabase_with_token
import time

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.post("/upload")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    type: str = Form(...),
):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    user_resp = sb.auth.get_user(token)
    user = user_resp.user
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Build storage path
    file_ext = file.filename.rsplit(".", 1)[-1] if "." in file.filename else "bin"
    file_path = f"{user.id}/{int(time.time() * 1000)}.{file_ext}"

    # Read file bytes
    file_bytes = await file.read()

    # Upload to Supabase Storage
    sb.storage.from_("documents").upload(file_path, file_bytes)

    # Create document record
    result = (
        sb.table("documents")
        .insert({
            "user_id": user.id,
            "file_url": file_path,
            "file_name": file.filename,
            "type": type,
            "status": "processing",
        })
        .execute()
    )

    return result.data[0] if result.data else result.data


@router.delete("/{document_id}")
async def delete_document(document_id: str, body: DocumentDeleteRequest, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    # Remove file from storage
    sb.storage.from_("documents").remove([body.file_url])

    # Delete document record
    sb.table("documents").delete().eq("id", document_id).execute()
    return {"ok": True}


@router.patch("/{document_id}/status")
async def update_document_status(document_id: str, body: StatusUpdate, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    sb.table("documents").update({"status": body.status}).eq("id", document_id).execute()
    return {"ok": True}


@router.get("/{document_id}/signed-url")
async def get_signed_url(document_id: str, request: Request, file_path: str = ""):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = sb.storage.from_("documents").create_signed_url(file_path, 3600)
    return {"signedUrl": result.get("signedURL") or result.get("signedUrl") or ""}
