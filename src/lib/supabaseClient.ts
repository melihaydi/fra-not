import { createClient } from '@supabase/supabase-js';

// Public project URL + anon key — safe to ship in client code. Every table
// this key can touch is protected by Row Level Security policies (see
// supabase/schema.sql), so the key alone can't read or write another
// user's data.
const SUPABASE_URL = 'https://trwyeonpfcletwlprteg.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRyd3llb25wZmNsZXR3bHBydGVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5NDY4NDgsImV4cCI6MjEwMTUyMjg0OH0.K4F519cNB_5_L9U-vHph882Qbg1Fq8cNKeeqQ8P0KYI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
