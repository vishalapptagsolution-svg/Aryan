import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://rzsftdtutlnrvtoztucc.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6c2Z0ZHR1dGxucnZ0b3p0dWNjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE5OTAwMDEsImV4cCI6MjA4NzU2NjAwMX0.jWW8I8zxVY_WTBgNEN4S343p8mSzxlHgerUzpSGfGjA';

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseKey);

export const isSupabaseConfigured = true;
