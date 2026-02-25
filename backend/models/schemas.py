from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────

class SignUpRequest(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None


class SignInRequest(BaseModel):
    email: str
    password: str


# ── Vendors ───────────────────────────────────────────────────────

class VendorCreate(BaseModel):
    vendor_name: str


class Vendor(BaseModel):
    id: str
    user_id: str
    vendor_name: str
    created_at: str


# ── Documents ─────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: str
    user_id: str
    file_url: str
    file_name: str
    type: str
    status: str
    upload_date: str


class StatusUpdate(BaseModel):
    status: str


# ── Invoices ──────────────────────────────────────────────────────

class InvoiceCreate(BaseModel):
    document_id: str
    vendor_id: str
    invoice_number: str
    invoice_date: str
    due_date: str
    total_amount: float
    tax_amount: float
    payment_status: str
    summary_text: str
    items: Optional[Any] = None
    confidence_score: float


class InvoiceOut(BaseModel):
    id: str
    document_id: str
    vendor_id: str
    invoice_number: str
    invoice_date: str
    due_date: str
    total_amount: float
    tax_amount: float
    payment_status: str
    summary_text: str
    items: Optional[Any] = None
    confidence_score: float
    created_at: str
    vendors: Optional[Any] = None
    documents: Optional[Any] = None


class PaymentStatusUpdate(BaseModel):
    payment_status: str


# ── Contracts ─────────────────────────────────────────────────────

class ContractCreate(BaseModel):
    document_id: str
    parties: str
    start_date: str
    end_date: str
    payment_terms: str
    summary_text: str
    status: str


class ContractOut(BaseModel):
    id: str
    document_id: str
    parties: str
    start_date: str
    end_date: str
    payment_terms: str
    summary_text: str
    status: str
    created_at: str
    documents: Optional[Any] = None


# ── Dashboard ─────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    totalInvoices: int
    pendingAmount: float
    activeContracts: int
    dueThisWeek: int
    recentDocs: List[Any]


# ── Analytics ─────────────────────────────────────────────────────

class AnalyticsResponse(BaseModel):
    invoices: List[Any]
    contractCount: int
    documents: List[Any]


# ── AI Extraction ─────────────────────────────────────────────────

class ExtractRequest(BaseModel):
    documentId: str
    fileUrl: str
    docType: str  # 'invoice' or 'contract'


class ExtractResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    error: Optional[str] = None


# ── Document delete needs file_url ────────────────────────────────

class DocumentDeleteRequest(BaseModel):
    file_url: str
