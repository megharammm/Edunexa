
import { supabase } from "/assets/supabase-client.js";

// Get the currently logged-in student's profile
export async function getMyProfile() {
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please sign in first.");
  }

  const { data, error } = await supabase
    .from("student_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  return data;
}

// Update the currently logged-in student's profile
export async function updateMyProfile(profile) {
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please sign in first.");
  }

  const allowedFields = [
    "full_name",
    "mobile",
    "college",
    "degree"
  ];

  const updates = {};

  allowedFields.forEach((field) => {
    if (Object.hasOwn(profile, field)) {
      updates[field] = profile[field]?.trim() || null;
    }
  });

  if (Object.keys(updates).length === 0) {
    throw new Error("No profile details provided.");
  }

  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from("student_profiles")
    .update(updates)
    .eq("id", user.id)
    .select()
    .single();

  if (error) throw error;

  return data;
}
