from fastapi import APIRouter, Request
from dependencies import get_token
from supabase_client import get_supabase_with_token
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
async def get_dashboard_stats(request: Request):
    token = get_token(request)
    sb = get_supabase_with_token(token)

    # Fetch all data concurrently (sync calls here, but Supabase is fast)
    invoices_res = sb.table("invoice_data").select("total_amount, payment_status, due_date").execute()
    contracts_res = sb.table("contract_data").select("status").execute()
    documents_res = (
        sb.table("documents")
        .select("file_name, type, status, upload_date")
        .order("upload_date", desc=True)
        .limit(5)
        .execute()
    )

    invoices = invoices_res.data or []
    contracts = contracts_res.data or []
    recent_docs = documents_res.data or []

    total_invoices = len(invoices)
    pending_amount = sum(
        (i.get("total_amount") or 0)
        for i in invoices
        if i.get("payment_status") == "pending"
    )
    active_contracts = sum(1 for c in contracts if c.get("status") == "active")

    now = datetime.utcnow()
    week_from_now = now + timedelta(days=7)
    due_this_week = 0
    for i in invoices:
        due_date_str = i.get("due_date")
        if not due_date_str:
            continue
        try:
            due = datetime.fromisoformat(due_date_str.replace("Z", "+00:00"))
            # Make naive for comparison
            due = due.replace(tzinfo=None)
        except (ValueError, TypeError):
            continue
        if now <= due <= week_from_now and i.get("payment_status") != "paid":
            due_this_week += 1

    return {
        "totalInvoices": total_invoices,
        "pendingAmount": pending_amount,
        "activeContracts": active_contracts,
        "dueThisWeek": due_this_week,
        "recentDocs": recent_docs,
    }
