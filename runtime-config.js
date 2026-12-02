function validSupabaseUrl(value) {
  return /^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(value)
    || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/?$/i.test(value);
}

export function publicRuntimeConfig(env = process.env) {
  const url = typeof env.SUPABASE_URL === "string" ? env.SUPABASE_URL.trim() : "";
  const publishableKey = typeof env.SUPABASE_PUBLISHABLE_KEY === "string"
    ? env.SUPABASE_PUBLISHABLE_KEY.trim()
    : "";
  const configured = Boolean(url || publishableKey);

  if (configured && (!validSupabaseUrl(url) || !/^sb_publishable_[\w-]+$/.test(publishableKey))) {
    throw new Error("Verifique SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY.");
  }

  return {
    url,
    publishableKey,
    oauthProviders: {
      google: configured && env.SUPABASE_GOOGLE_ENABLED === "true",
      github: configured && env.SUPABASE_GITHUB_ENABLED === "true",
    },
  };
}
