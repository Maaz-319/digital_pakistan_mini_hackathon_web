export function throwIfSupabaseError(error, operation) {
  if (!error) {
    return;
  }

  const detail =
    error instanceof Error
      ? error.message
      : typeof error.message === "string"
        ? error.message
        : "The Supabase request failed.";
  const code =
    error instanceof Error || typeof error.code !== "string"
      ? ""
      : ` (${error.code})`;
  const serviceError = new Error(`${operation}: ${detail}${code}`);
  serviceError.cause = error;
  throw serviceError;
}

export async function requireAuthenticatedUser(supabase, operation) {
  const { data, error } = await supabase.auth.getUser();
  throwIfSupabaseError(error, `${operation} could not verify your session`);

  if (!data.user) {
    throw new Error(`Sign in before you ${operation.toLowerCase()}.`);
  }

  return data.user;
}
