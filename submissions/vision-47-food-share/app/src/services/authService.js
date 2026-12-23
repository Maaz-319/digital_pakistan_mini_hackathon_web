import { getSupabaseClient } from "../lib/supabaseClient.js";

export async function signInWithEmail({ email, password }) {
  const supabase = getSupabaseClient();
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

export async function registerWithEmail({
  fullName,
  email,
  password,
  phoneNumber,
  accountRole,
  city,
}) {
  if (!["donor", "receiver"].includes(accountRole)) {
    throw new Error("Public registration is available for Donors and Receivers only.");
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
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
    throw error;
  }

  if (!data.user || data.user.identities?.length === 0) {
    throw new Error(
      "We couldn't create this account. If you already have an account, try signing in.",
    );
  }

  return {
    confirmationRequired: !data.session,
    email: data.user.email,
  };
}
