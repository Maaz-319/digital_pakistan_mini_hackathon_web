import {
  createSupabaseSignupClient,
  getSupabaseClient,
} from "../lib/supabaseClient.js";

const DUPLICATE_SIGNUP_ERROR_CODES = new Set([
  "email_exists",
  "user_already_exists",
]);

export async function signInWithEmail(
  { email, password },
  supabase = getSupabaseClient(),
) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  if (!data.user) {
    throw new Error("We couldn't sign you in. Please try again.");
  }

  return data.user;
}

export async function signOutWithEmail(supabase = getSupabaseClient()) {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    throw error;
  }
}

export async function registerWithEmail({
  fullName,
  email,
  password,
  phoneNumber,
  accountRole,
  city,
}, supabase) {
  if (!["donor", "receiver"].includes(accountRole)) {
    throw new Error("Public registration is available for Donors and Receivers only.");
  }

  const client = supabase ?? createSupabaseSignupClient();
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim(),
        requested_role: accountRole,
        city: city.trim(),
      },
    },
  });

  if (error) {
    if (DUPLICATE_SIGNUP_ERROR_CODES.has(error.code)) {
      return { submitted: true };
    }

    throw error;
  }

  if (!data.user) {
    throw new Error("We couldn't process this registration. Please try again.");
  }

  return { submitted: true };
}

export async function loadUserAccount(userId, supabase = getSupabaseClient()) {
  const [profileResult, rolesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone_number, city, preferred_language")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);

  if (profileResult.error) {
    throw profileResult.error;
  }

  if (rolesResult.error) {
    throw rolesResult.error;
  }

  if (!profileResult.data) {
    throw new Error("Your account profile is missing. Please contact support.");
  }

  if (!Array.isArray(rolesResult.data)) {
    throw new Error("Your account roles could not be loaded. Please try again.");
  }

  return {
    profile: profileResult.data,
    roles: rolesResult.data.map(({ role }) => role),
  };
}
