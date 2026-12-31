import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { isTauriRuntime } from "@/db/repository";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? "";
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? "";

export const DESKTOP_OAUTH_PORT = 43821;
export const DESKTOP_OAUTH_REDIRECT = `http://127.0.0.1:${DESKTOP_OAUTH_PORT}/auth/callback`;

let client: SupabaseClient | null = null;
let currentUser: User | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_URL.includes("YOUR_PROJECT_REF") &&
      !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY")
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: !isTauriRuntime(),
      },
    });
  }
  return client;
}

export function setActiveAuthUser(user: User | null): void {
  currentUser = user;
}

export function getActiveAuthUser(): User | null {
  return currentUser;
}

export function getActiveUserId(): string | null {
  return currentUser?.id ?? null;
}

export async function signInWithGoogle(
  onAuthUrlReady?: (url: string) => void
): Promise<User> {
  const sb = getSupabaseClient();
  if (!sb) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env."
    );
  }

  if (isTauriRuntime()) {
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: DESKTOP_OAUTH_REDIRECT,
        skipBrowserRedirect: true,
      },
    });
    if (error || !data?.url) {
      throw new Error(error?.message || "Gagal memulai login Google.");
    }

    onAuthUrlReady?.(data.url);

    const { invoke } = await import("@tauri-apps/api/core");
    const code = await invoke<string>("oauth_wait_callback", {
      authUrl: data.url,
      port: DESKTOP_OAUTH_PORT,
    });

    const { data: sessionData, error: exchangeErr } =
      await sb.auth.exchangeCodeForSession(code);
    if (exchangeErr || !sessionData.user) {
      throw new Error(
        exchangeErr?.message || "Gagal menyelesaikan sesi login Google."
      );
    }
    setActiveAuthUser(sessionData.user);
    return sessionData.user;
  }

  // Fallback Browser Dev: redirect OAuth standar
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) {
    throw new Error(error.message);
  }
  throw new Error("Mengarahkan ke halaman login Google...");
}

export async function signOutGoogle(): Promise<void> {
  const sb = getSupabaseClient();
  setActiveAuthUser(null);
  if (sb) {
    await sb.auth.signOut();
  }
}
