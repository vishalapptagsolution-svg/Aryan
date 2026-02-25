import { supabase } from '@/lib/supabase';

// ── Helper: get the current user's access token for API calls ────
async function getAccessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('Not authenticated');
  return token;
}

// ── Helper: call Python backend with auth ────────────────────────
async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `API error ${res.status}`);
  }
  return res.json();
}

// ── Types (unchanged) ────────────────────────────────────────────

export interface Vendor {
  id: string;
  user_id: string;
  vendor_name: string;
  created_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  file_url: string;
  file_name: string;
  type: 'invoice' | 'contract';
  status: 'processing' | 'saved' | 'cancelled';
  upload_date: string;
}

export interface InvoiceData {
  id: string;
  document_id: string;
  vendor_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  total_amount: number;
  tax_amount: number;
  payment_status: 'paid' | 'pending' | 'overdue';
  summary_text: string;
  items?: any[];
  confidence_score: number;
  created_at: string;
  vendors?: Vendor;
  documents?: Document;
}

export interface ContractData {
  id: string;
  document_id: string;
  parties: string;
  start_date: string;
  end_date: string;
  payment_terms: string;
  summary_text: string;
  status: 'active' | 'expired' | 'pending';
  created_at: string;
  documents?: Document;
}

// ── Vendors ──────────────────────────────────────────────────────

export async function fetchVendors(): Promise<Vendor[]> {
  return apiFetch('/api/vendors');
}

export async function createVendor(vendorName: string): Promise<Vendor> {
  return apiFetch('/api/vendors', {
    method: 'POST',
    body: JSON.stringify({ vendor_name: vendorName }),
  });
}

export async function deleteVendor(id: string): Promise<void> {
  await apiFetch(`/api/vendors/${id}`, { method: 'DELETE' });
}

// ── Documents ────────────────────────────────────────────────────

export async function uploadDocument(
  file: File,
  type: 'invoice' | 'contract',
): Promise<Document> {
  const token = await getAccessToken();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);

  const res = await fetch('/api/documents/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(body || `Upload error ${res.status}`);
  }
  return res.json();
}

export async function deleteDocument(id: string, fileUrl: string): Promise<void> {
  await apiFetch(`/api/documents/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ file_url: fileUrl }),
  });
}

export async function updateDocumentStatus(id: string, status: string): Promise<void> {
  await apiFetch(`/api/documents/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getDocumentSignedUrl(filePath: string): Promise<string> {
  const data = await apiFetch<{ signedUrl: string }>(
    `/api/documents/_/signed-url?file_path=${encodeURIComponent(filePath)}`,
  );
  return data.signedUrl;
}

// ── Invoice Data ─────────────────────────────────────────────────

export async function fetchInvoices(): Promise<InvoiceData[]> {
  return apiFetch('/api/invoices');
}

export async function createInvoice(invoiceData: {
  document_id: string;
  vendor_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  total_amount: number;
  tax_amount: number;
  payment_status: string;
  summary_text: string;
  items?: any[];
  confidence_score: number;
}): Promise<any> {
  return apiFetch('/api/invoices', {
    method: 'POST',
    body: JSON.stringify(invoiceData),
  });
}

export async function deleteInvoice(
  invoiceId: string,
  documentId: string,
  fileUrl: string,
): Promise<void> {
  await apiFetch(
    `/api/invoices/${invoiceId}?document_id=${encodeURIComponent(documentId)}&file_url=${encodeURIComponent(fileUrl)}`,
    { method: 'DELETE' },
  );
}

export async function updateInvoiceStatus(id: string, payment_status: string): Promise<void> {
  await apiFetch(`/api/invoices/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ payment_status }),
  });
}

// ── Contract Data ────────────────────────────────────────────────

export async function fetchContracts(): Promise<ContractData[]> {
  return apiFetch('/api/contracts');
}

export async function createContract(contractData: {
  document_id: string;
  parties: string;
  start_date: string;
  end_date: string;
  payment_terms: string;
  summary_text: string;
  status: string;
}): Promise<any> {
  return apiFetch('/api/contracts', {
    method: 'POST',
    body: JSON.stringify(contractData),
  });
}

export async function deleteContract(
  contractId: string,
  documentId: string,
  fileUrl: string,
): Promise<void> {
  await apiFetch(
    `/api/contracts/${contractId}?document_id=${encodeURIComponent(documentId)}&file_url=${encodeURIComponent(fileUrl)}`,
    { method: 'DELETE' },
  );
}

// ── Dashboard stats ──────────────────────────────────────────────

export async function fetchDashboardStats() {
  return apiFetch('/api/dashboard/stats');
}

// ── Analytics ────────────────────────────────────────────────────

export async function fetchAnalyticsData() {
  return apiFetch('/api/analytics');
}
