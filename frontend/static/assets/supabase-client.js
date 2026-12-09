
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://yloagrmcpgpaxeohinzh.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
