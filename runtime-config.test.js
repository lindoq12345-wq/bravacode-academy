import test from "node:test";
import assert from "node:assert/strict";
import { publicRuntimeConfig } from "./runtime-config.js";

test("does not enable Supabase or OAuth when environment variables are absent", () => {
  assert.deepEqual(publicRuntimeConfig({}), {
    url: "",
    publishableKey: "",
    oauthProviders: { google: false, github: false },
  });
});

test("returns only validated public configuration and explicitly enabled providers", () => {
  const config = publicRuntimeConfig({
    SUPABASE_URL: "https://academy.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example_key",
    SUPABASE_GOOGLE_ENABLED: "true",
    SUPABASE_GITHUB_ENABLED: "false",
    SUPABASE_SERVICE_ROLE_KEY: "must-not-be-returned",
  });

  assert.deepEqual(config, {
    url: "https://academy.supabase.co",
    publishableKey: "sb_publishable_example_key",
    oauthProviders: { google: true, github: false },
  });
  assert.equal(JSON.stringify(config).includes("must-not-be-returned"), false);
});

test("rejects malformed or secret keys rather than exposing them", () => {
  assert.throws(() => publicRuntimeConfig({
    SUPABASE_URL: "https://academy.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "service_role_secret",
  }), /SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY/);
  assert.throws(() => publicRuntimeConfig({
    SUPABASE_URL: "http://supabase.example.com",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example_key",
  }), /SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY/);
});

test("permits local Supabase development over loopback HTTP", () => {
  assert.equal(publicRuntimeConfig({
    SUPABASE_URL: "http://127.0.0.1:54321",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_key",
  }).url, "http://127.0.0.1:54321");
});
