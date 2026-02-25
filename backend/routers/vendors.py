from fastapi import APIRouter, Depends, Request
from models.schemas import VendorCreate
from dependencies import get_token
from supabase_client import get_supabase_with_token

router = APIRouter(prefix="/api/vendors", tags=["vendors"])


@router.get("")
async def list_vendors(request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = sb.table("vendors").select("*").order("created_at", desc=True).execute()
    return result.data


@router.post("")
async def create_vendor(body: VendorCreate, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    # Get the current user
    user_resp = sb.auth.get_user(token)
    user = user_resp.user
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = (
        sb.table("vendors")
        .insert({"vendor_name": body.vendor_name, "user_id": user.id})
        .execute()
    )
    return result.data[0] if result.data else result.data


@router.delete("/{vendor_id}")
async def delete_vendor(vendor_id: str, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    sb.table("vendors").delete().eq("id", vendor_id).execute()
    return {"ok": True}
