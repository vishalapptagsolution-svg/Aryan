-- ============================================================
-- DocuFlow AI - Complete Supabase Database Setup
-- Run this ENTIRE script in the Supabase SQL Editor
-- It is safe to run multiple times (uses IF NOT EXISTS)
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ─────────────────────────────────────────────────────────────
-- TABLE: vendors
-- Stores vendor/company information per user
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.vendors (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    vendor_name TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vendors_select" ON public.vendors;
DROP POLICY IF EXISTS "vendors_insert" ON public.vendors;
DROP POLICY IF EXISTS "vendors_delete" ON public.vendors;

CREATE POLICY "vendors_select" ON public.vendors
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "vendors_insert" ON public.vendors
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "vendors_delete" ON public.vendors
    FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS vendors_user_id_idx ON public.vendors(user_id);


-- ─────────────────────────────────────────────────────────────
-- TABLE: documents
-- Tracks uploaded files stored in Supabase Storage
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.documents (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    file_url    TEXT NOT NULL,
    file_name   TEXT NOT NULL,
    type        TEXT NOT NULL CHECK (type IN ('invoice', 'contract')),
    status      TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'saved', 'failed')),
    upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "documents_select" ON public.documents;
DROP POLICY IF EXISTS "documents_insert" ON public.documents;
DROP POLICY IF EXISTS "documents_update" ON public.documents;
DROP POLICY IF EXISTS "documents_delete" ON public.documents;

CREATE POLICY "documents_select" ON public.documents
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "documents_insert" ON public.documents
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "documents_update" ON public.documents
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "documents_delete" ON public.documents
    FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS documents_user_id_idx    ON public.documents(user_id);
CREATE INDEX IF NOT EXISTS documents_upload_date_idx ON public.documents(upload_date DESC);
CREATE INDEX IF NOT EXISTS documents_type_idx       ON public.documents(type);
CREATE INDEX IF NOT EXISTS documents_status_idx     ON public.documents(status);


-- ─────────────────────────────────────────────────────────────
-- TABLE: invoice_data
-- Stores extracted invoice / bill / receipt data
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.invoice_data (
    id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id      UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    vendor_id        UUID NOT NULL REFERENCES public.vendors(id) ON DELETE RESTRICT,
    invoice_number   TEXT NOT NULL DEFAULT 'N/A',
    invoice_date     DATE NOT NULL,
    due_date         DATE NOT NULL,
    total_amount     NUMERIC(14, 2) NOT NULL DEFAULT 0,
    tax_amount       NUMERIC(14, 2) NOT NULL DEFAULT 0,
    payment_status   TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'overdue')),
    summary_text     TEXT,
    items            JSONB NOT NULL DEFAULT '[]'::JSONB,
    confidence_score NUMERIC(5, 2) NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add items column safely if this table already exists without it
ALTER TABLE public.invoice_data ADD COLUMN IF NOT EXISTS items JSONB NOT NULL DEFAULT '[]'::JSONB;

ALTER TABLE public.invoice_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "invoice_data_select" ON public.invoice_data;
DROP POLICY IF EXISTS "invoice_data_insert" ON public.invoice_data;
DROP POLICY IF EXISTS "invoice_data_update" ON public.invoice_data;
DROP POLICY IF EXISTS "invoice_data_delete" ON public.invoice_data;

-- RLS: Users can only see their own invoices (via document ownership)
CREATE POLICY "invoice_data_select" ON public.invoice_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "invoice_data_insert" ON public.invoice_data
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "invoice_data_update" ON public.invoice_data
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "invoice_data_delete" ON public.invoice_data
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE INDEX IF NOT EXISTS invoice_data_document_id_idx  ON public.invoice_data(document_id);
CREATE INDEX IF NOT EXISTS invoice_data_vendor_id_idx    ON public.invoice_data(vendor_id);
CREATE INDEX IF NOT EXISTS invoice_status_idx            ON public.invoice_data(payment_status);
CREATE INDEX IF NOT EXISTS invoice_due_date_idx          ON public.invoice_data(due_date);
CREATE INDEX IF NOT EXISTS invoice_created_at_idx        ON public.invoice_data(created_at DESC);


-- ─────────────────────────────────────────────────────────────
-- TABLE: contract_data
-- Stores extracted contract / agreement data
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.contract_data (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id   UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    parties       TEXT NOT NULL,
    start_date    DATE NOT NULL,
    end_date      DATE NOT NULL,
    payment_terms TEXT NOT NULL DEFAULT 'N/A',
    summary_text  TEXT,
    status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'terminated')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.contract_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contract_data_select" ON public.contract_data;
DROP POLICY IF EXISTS "contract_data_insert" ON public.contract_data;
DROP POLICY IF EXISTS "contract_data_update" ON public.contract_data;
DROP POLICY IF EXISTS "contract_data_delete" ON public.contract_data;

-- RLS: Users can only see their own contracts (via document ownership)
CREATE POLICY "contract_data_select" ON public.contract_data
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "contract_data_insert" ON public.contract_data
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "contract_data_update" ON public.contract_data
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE POLICY "contract_data_delete" ON public.contract_data
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.documents d
            WHERE d.id = document_id AND d.user_id = auth.uid()
        )
    );

CREATE INDEX IF NOT EXISTS contract_data_document_id_idx ON public.contract_data(document_id);
CREATE INDEX IF NOT EXISTS contract_status_idx           ON public.contract_data(status);
CREATE INDEX IF NOT EXISTS contract_end_date_idx         ON public.contract_data(end_date);
CREATE INDEX IF NOT EXISTS contract_created_at_idx       ON public.contract_data(created_at DESC);


-- ─────────────────────────────────────────────────────────────
-- STORAGE BUCKET: documents
-- Stores the uploaded PDF/image files
-- ─────────────────────────────────────────────────────────────

-- Create the storage bucket (only runs if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Drop old policies to ensure clean state
DROP POLICY IF EXISTS "storage_select" ON storage.objects;
DROP POLICY IF EXISTS "storage_insert" ON storage.objects;
DROP POLICY IF EXISTS "storage_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_delete" ON storage.objects;

-- Allow authenticated users to view/download their own files
CREATE POLICY "storage_select" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow authenticated users to upload files into their own folder
CREATE POLICY "storage_insert" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow authenticated users to update their own files
CREATE POLICY "storage_update" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow authenticated users to delete their own files
CREATE POLICY "storage_delete" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );


-- ─────────────────────────────────────────────────────────────
-- HELPER FUNCTION: Expire overdue contracts automatically
-- Call this manually or schedule via pg_cron if available
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.expire_old_contracts()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    UPDATE public.contract_data
    SET status = 'expired'
    WHERE status = 'active'
      AND end_date < CURRENT_DATE;
END;
$$;


-- ─────────────────────────────────────────────────────────────
-- HELPER FUNCTION: Mark overdue invoices automatically
-- Call this manually or schedule via pg_cron if available
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.mark_overdue_invoices()
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    UPDATE public.invoice_data
    SET payment_status = 'overdue'
    WHERE payment_status = 'pending'
      AND due_date < CURRENT_DATE;
END;
$$;


-- ─────────────────────────────────────────────────────────────
-- QUICK VERIFICATION QUERIES (run after setup to confirm)
-- ─────────────────────────────────────────────────────────────
/*
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- Should return: contract_data, documents, invoice_data, vendors

SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd;

SELECT * FROM storage.buckets WHERE id = 'documents';
*/
