"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import {
  DESKTOP_OAUTH_REDIRECT,
  isSupabaseConfigured,
  signInWithGoogle,
} from "@/lib/supabase";
import { openExternalJobUrl } from "@/lib/job-search";
import { MODAL_TRANSITION } from "@/lib/motion";
import { RacikLogo } from "@/components/ui/RacikLogo";

interface LoginScreenProps {
  onSignedIn: (user: User) => void;
}

export function LoginScreen({ onSignedIn }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [pendingAuthUrl, setPendingAuthUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const handleGoogleLogin = async () => {
    setError(null);
    setPendingAuthUrl(null);
    setCopiedLink(false);
    setSigningIn(true);
    try {
      const user = await signInWithGoogle((url) => {
        setPendingAuthUrl(url);
      });
      onSignedIn(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("Mengarahkan ke halaman login Google")) {
        setError(msg);
      }
    } finally {
      setSigningIn(false);
      setPendingAuthUrl(null);
    }
  };

  const handleCopyAuthUrl = async () => {
    if (!pendingAuthUrl) return;
    try {
      await navigator.clipboard.writeText(pendingAuthUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback jika clipboard dibatasi
    }
  };

  return (
    <main className="flex min-h-full w-full items-center justify-center bg-[#FAF8FD] px-6 py-12">
      <motion.section
        aria-labelledby="login-heading"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={MODAL_TRANSITION}
        className="w-full max-w-[440px] rounded-[18px] border border-[#E6DDF2] bg-white p-8 sm:p-10 shadow-[var(--shadow-soft)]"
      >
        <div className="flex items-center gap-2.5">
          <RacikLogo className="h-9 w-9 shrink-0 rounded-[10px]" />
          <span className="text-[15px] font-semibold tracking-tight text-[#1B0F2E]">
            Racik
          </span>
        </div>

        <div className="mt-7 space-y-2.5">
          <h1
            id="login-heading"
            className="text-[24px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#1B0F2E]"
          >
            Simpan CV dan lamaran di satu tempat
          </h1>
          <p className="text-[14px] leading-[1.6] text-[#5C4D73]">
            Masuk dengan akun Google untuk membuka Master Profile, Bank Jawaban,
            dan riwayat CV kamu dari perangkat mana saja.
          </p>
        </div>

        <div className="mt-8">
          {!configured ? (
            <div
              role="alert"
              className="rounded-[14px] border border-[#D8C7F3] bg-[#F3EEF9] p-4 text-left text-[13px] leading-relaxed text-[#6D28D9] space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Supabase belum dikonfigurasi</span>
              </div>
              <p>
                Salin <code>.env.example</code> menjadi <code>.env</code>, lalu
                isi <code>VITE_SUPABASE_URL</code> dan{" "}
                <code>VITE_SUPABASE_ANON_KEY</code> dari proyek Supabase kamu.
              </p>
              <p className="text-[12px]">
                Tambahkan Redirect URL <code>{DESKTOP_OAUTH_REDIRECT}</code> dan
                jalankan <code>supabase/schema.sql</code>.
              </p>
            </div>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void handleGoogleLogin()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-[#6D28D9] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(109,40,217,0.55)] transition-colors hover:bg-[#5B21B6] active:bg-[#2E054E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Menunggu konfirmasi di browser...</span>
                </>
              ) : (
                <>
                  <svg
                    className="h-[18px] w-[18px] shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.45c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.19-2.08H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.72 8.02 22 12 22z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M6.3 13.75a5.98 5.98 0 0 1 0-3.5V7.61H2.89a10 10 0 0 0 0 8.78l3.41-2.64z"
                    />
                    <path
                      fill="#4285F4"
                      d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2 8.02 2 4.57 4.28 2.89 7.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
                    />
                  </svg>
                  <span>Lanjutkan dengan Google</span>
                </>
              )}
            </button>
          )}
        </div>

        {signingIn && pendingAuthUrl && (
          <div className="mt-4 rounded-[12px] border border-[#E6DDF2] bg-[#FAF8FD] p-3.5 space-y-2.5">
            <p className="text-[12px] leading-snug text-[#5C4D73]">
              Jika browser belum terbuka otomatis, buka halaman login lewat tombol di bawah lalu kembali ke aplikasi Racik:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={pendingAuthUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  void openExternalJobUrl(pendingAuthUrl);
                }}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#6D28D9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5B21B6]"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span>Buka Login di Browser</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyAuthUrl()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border border-[#E6DDF2] bg-white px-3 py-2 text-xs font-medium text-[#6D28D9] transition-colors hover:bg-[#F3EEF9] cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-[12px] border border-[#D8C7F3] bg-[#F3EEF9] px-3.5 py-2.5 text-[13px] leading-snug text-[#6D28D9]"
          >
            {error}
          </p>
        )}

        <p className="mt-5 text-[12px] leading-relaxed text-[#5C4D73]">
          Halaman login Google akan terbuka di browser kamu.
        </p>
      </motion.section>
    </main>
  );
}
