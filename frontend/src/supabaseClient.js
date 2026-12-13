import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || "https://tpjmdoyigvpvskbxupmz.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRwam1kb3lpZ3ZwdnNrYnh1cG16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwOTE2NTksImV4cCI6MjExMTY2NzY1OX0.bdqUyDfKvgPbDctIt00RaH49egT6mIQe-ZsVTij96Dg";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);