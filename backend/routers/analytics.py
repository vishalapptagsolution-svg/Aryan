from fastapi import APIRouter, Request
from dependencies import get_token
from supabase_client import get_supabase_with_token

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("")
async def get_analytics(request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    invoices_res = (
        sb.table("invoice_data")
        .select("total_amount, invoice_date, payment_status, vendor_id, vendors(vendor_name)")
        .execute()
    )

    contracts_res = sb.table("contract_data").select("id").execute()
    documents_res = sb.table("documents").select("type").execute()

    return {
        "invoices": invoices_res.data or [],
        "contractCount": len(contracts_res.data) if contracts_res.data else 0,
        "documents": documents_res.data or [],
    }
