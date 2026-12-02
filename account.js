import { loadSupabaseConfig, supabaseConfig } from "./config.js?v=0.4.0-pix2";

const sdkUrl = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
const columns = "completed_lessons,lesson_drafts,revision";
let clientPromise;

export function isAccountConfigured() {
  const { url, publishableKey } = supabaseConfig;
  return (/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(url)
      || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/?$/i.test(url))
    && /^sb_publishable_[\w-]+$/.test(publishableKey);
}

export function enabledOAuthProviders() {
  return Object.entries(supabaseConfig.oauthProviders)
    .filter(([, enabled]) => enabled)
    .map(([provider]) => provider);
}

async function client() {
  if (!isAccountConfigured()) throw Error("Conecte o projeto Supabase.");
  clientPromise ??= import(sdkUrl)
    .then(({ createClient }) => createClient(supabaseConfig.url, supabaseConfig.publishableKey))
    .catch(error => { clientPromise = undefined; throw error; });
  return clientPromise;
}

function checked({ data, error }) {
  if (error) throw error;
  return data;
}

function student(user) {
  return user ? { uid: user.id, email: user.email, emailVerified: Boolean(user.email_confirmed_at) } : null;
}

export async function initializeAccount(onChange = () => {}) {
  try {
    await loadSupabaseConfig();
  } catch (error) {
    return { configured: true, user: null, error: error.message || "Falha ao carregar a configuração da conta." };
  }
  if (!isAccountConfigured()) return { configured: false, user: null, error: "" };
  try {
    // A recuperação pode redirecionar com o tipo no fragmento antes do roteador.
    const { auth } = await client();
    auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      setTimeout(() => onChange(student(session?.user), event), 0);
    });
    const { session } = checked(await auth.getSession());
    return { configured: true, user: student(session?.user), error: "" };
  } catch (error) {
    return { configured: true, user: null, error: error.message || "Falha ao conectar a conta." };
  }
}

function returnTo() {
  return new URL(location.pathname, location.origin).href;
}

export async function createStudentAccount(email, password, displayName) {
  const { auth } = await client();
  return checked(await auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: returnTo(), data: { name: displayName.trim() } },
  }));
}

export async function signInWithProvider(provider) {
  if (!enabledOAuthProviders().includes(provider)) throw Error("Este provedor de login não está habilitado.");
  const { auth } = await client();
  checked(await auth.signInWithOAuth({ provider, options: { redirectTo: returnTo() } }));
}

export async function signInAccount(email, password) {
  const { auth } = await client();
  return student(checked(await auth.signInWithPassword({email: email.trim(), password})).user);
}

export async function sendVerificationEmail(email) {
  const { auth } = await client();
  checked(await auth.resend({type: "signup", email: email.trim(), options: {emailRedirectTo: returnTo()}}));
}

export async function sendPasswordReset(email) {
  const { auth } = await client();
  checked(await auth.resetPasswordForEmail(email.trim(), {redirectTo: returnTo()}));
}

export async function updatePassword(password) {
  const { auth } = await client();
  checked(await auth.updateUser({password}));
}

export async function signOutAccount() {
  const { auth } = await client();
  checked(await auth.signOut({scope: "local"}));
}

export async function loadStudentProgress(userId) {
  const db = await client();
  return checked(await db.from("student_progress").select(columns).eq("user_id", userId).maybeSingle());
}

export async function saveStudentProgress(userId, snapshot, remote) {
  const db = await client();
  const data = {
    completed_lessons: snapshot.completed_lessons,
    lesson_drafts: snapshot.lesson_drafts,
    revision: (remote?.revision ?? 0) + 1,
    updated_at: new Date().toISOString(),
  };
  if (!remote) {
    const result = await db.from("student_progress").insert({...data, user_id: userId});
    if (result.error?.code === "23505") return false;
    checked(result);
    return true;
  }
  const saved = checked(await db.from("student_progress").update(data).eq("user_id", userId)
    .eq("revision", remote.revision).select("revision").maybeSingle());
  return Boolean(saved);
}

export async function exportOwnData() {
  const db = await client();
  return checked(await db.rpc("export_my_data"));
}

export async function deleteOwnAccount() {
  const db = await client();
  checked(await db.rpc("delete_my_account"));
  const { auth } = await client();
  checked(await auth.signOut({ scope: "local" }));
}

