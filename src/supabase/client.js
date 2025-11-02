import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ybzvpgclqatwixzsahdu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlienZwZ2NscWF0d2l4enNhaGR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNzgxNDIsImV4cCI6MjA3NzY1NDE0Mn0.Rgb9ASLyOvJANMpR4K3zTzUUPBkzlW_boUoApwSbQcY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
