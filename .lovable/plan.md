

# AI Document Intelligence & Business Automation Platform

## Overview
A production-grade SaaS dashboard for businesses to upload invoices, bills, receipts, and contracts — with AI-powered data extraction, vendor management, analytics, and automation-ready architecture. Bold, data-rich design inspired by Stripe Dashboard with dark accents and dense, information-packed layouts.

---

## Phase 1: Foundation & Authentication

### Authentication System
- **Sign Up** page with email/password registration
- **Login** page with session handling
- **Logout** functionality
- Protected routes — unauthenticated users redirected to login
- Post-login redirect to Dashboard

### Database Schema (Supabase)
Set up all tables with Row-Level Security:
- **vendors** — id, user_id, vendor_name, created_at
- **documents** — id, user_id, file_url, type (invoice/contract), status (processing/saved), upload_date
- **invoice_data** — document_id, vendor_id, invoice_number, dates, totals, tax, payment_status, summary_text, confidence_score
- **contract_data** — document_id, parties, dates, payment_terms, summary_text, status
- **alerts** — linked to invoices/contracts, alert_type, status
- **Supabase Storage bucket**: `documents` for uploaded files

---

## Phase 2: Dashboard Layout

### Sidebar Navigation
Collapsible sidebar with icons for:
- 🏠 Dashboard Home
- 📄 Invoices
- 📑 Contracts
- 🏢 Vendors
- ⬆️ Upload Document
- 📊 Analytics

### Dashboard Home
- Summary cards: total invoices, pending payments, upcoming due dates, active contracts
- Recent uploads list
- Quick action buttons

---

## Phase 3: Upload Document Flow (Core Feature)

### Step 1 — Upload
- Upload modal accepting PDF and image files
- File uploaded to Supabase Storage `documents` bucket
- Temporary record created in `documents` table with status "processing"
- Loading/processing state shown to user

### Step 2 — Simulated AI Processing
- Since n8n isn't set up yet, the popup form will open immediately after upload
- Architecture ready for n8n integration: the app will poll the `documents` table for a "ready" status flag, which n8n will set after OCR + LLM processing
- When n8n is connected later, it will fill extracted data and the form will auto-populate

### Step 3 — Editable Popup Form
- All extraction fields shown and editable (initially empty until n8n connected)
- **Vendor field intentionally left empty** — user must select from existing vendors dropdown or type a new vendor name
- Fields: invoice number, invoice date, due date, total amount, tax amount, line items, AI summary
- For contracts: parties, start/end dates, payment terms, summary

### Step 4 — Save / Cancel
- **Save**: Inserts data into `invoice_data` or `contract_data`, creates new vendor if needed, updates document status to "saved"
- **Cancel**: Deletes uploaded file from Storage, removes temporary document record, closes popup cleanly

---

## Phase 4: Invoice Module

### Invoice Table View
- Rich data table with columns: Vendor, Invoice #, Date, Amount, Tax, Status
- Search bar and filters (by vendor, date range, status)
- Pagination
- Row actions: View details, Download original file (via Supabase signed URL)

### Invoice Detail View
- Full extracted data display
- AI summary section with confidence score indicator
- Download original document button

---

## Phase 5: Contract Module

### Contract Table View
- Table with: Parties, Start Date, End Date, Payment Terms, Status, Summary
- Search and filter
- Download original contract
- Status tracking (active, expired, pending)

---

## Phase 6: Vendors Module

### Vendor Management
- List of all vendors with document count
- Add new vendor form
- Delete vendor option
- Vendor detail view showing all associated invoices

---

## Phase 7: Analytics Page

### Charts & Insights (using Recharts)
- **Vendor-wise spending** — bar chart showing top vendors by total spend
- **Monthly expense totals** — line/area chart of spending over time
- **Document type breakdown** — pie chart of invoices vs contracts
- **Payment status overview** — donut chart of paid vs pending vs overdue
- Data fetched directly from Supabase queries

---

## Phase 8: Professional Enhancements

- **Confidence score UI** — visual indicator on extracted data quality
- **CSV export** — download invoice/contract data as CSV
- **Loading & error states** — skeleton loaders, error boundaries, toast notifications
- **Responsive design** — works on tablets and desktops

---

## n8n Integration Architecture (Ready for Later)

The app will be built with clear integration points for n8n:
- After file upload, the app creates a document record and waits
- n8n webhook triggers on new uploads → runs OCR + LLM → writes extracted data back to Supabase
- App polls for completion and opens the pre-filled popup
- Alerts table ready for n8n to write due-date reminders, approval alerts, and weekly reports

When you set up n8n, you'll just need to create workflows that read from the `documents` table and write extracted data back.

