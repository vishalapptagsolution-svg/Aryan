import { supabase } from '@/lib/supabase';

export async function extractDocument(documentId: string, fileUrl: string, docType: 'invoice' | 'contract') {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) throw new Error('Not authenticated');

  const res = await fetch('/api/extract-document', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ documentId, fileUrl, docType }),
  });

  const data = await res.json();
  if (!data?.success) throw new Error(data?.error || 'AI extraction failed');
  return data.data;
}
