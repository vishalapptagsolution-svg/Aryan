from fastapi import APIRouter, Request
from models.schemas import ContractCreate
from dependencies import get_token
from supabase_client import get_supabase_with_token

router = APIRouter(prefix="/api/contracts", tags=["contracts"])


@router.get("")
async def list_contracts(request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = (
        sb.table("contract_data")
        .select("*, documents(*)")
        .order("created_at", desc=True)
        .execute()
    )
    return result.data


@router.post("")
async def create_contract(body: ContractCreate, request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)
    result = (
        sb.table("contract_data")
        .insert(body.model_dump())
        .execute()
    )
    return result.data[0] if result.data else result.data


@router.delete("/{contract_id}")
async def delete_contract(
    contract_id: str,
    request: Request,
    document_id: str = "",
    file_url: str = "",
):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    # Delete contract data first
    sb.table("contract_data").delete().eq("id", contract_id).execute()

    # Delete file from storage
    if file_url:
        sb.storage.from_("documents").remove([file_url])

    # Delete document record
    if document_id:
        sb.table("documents").delete().eq("id", document_id).execute()

    return {"ok": True}
