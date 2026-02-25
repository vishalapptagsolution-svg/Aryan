-- Run this in your Supabase SQL Editor to support the new Line Items feature

ALTER TABLE public.invoice_data 
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb;
