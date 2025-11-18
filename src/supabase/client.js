import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sfldonzjgyitlygzcdvq.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNmbGRvbnpqZ3lpdGx5Z3pjZHZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM0MDExMDIsImV4cCI6MjA3ODk3NzEwMn0.hQUJ6mKBItBO2sfPzUQKWPb0nOi6QAQ7ne61tAtcZgs';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
