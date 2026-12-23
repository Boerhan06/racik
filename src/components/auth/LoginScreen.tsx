"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import {
  DESKTOP_OAUTH_REDIRECT,
  isSupabaseConfigured,
  signInWithGoogle,
} from "@/lib/supabase";
import { MODAL_TRANSITION } from "@/lib/motion";
import { RacikLogo } from "@/components/ui/RacikLogo";

interface LoginScreenProps {
  onSignedIn: (user: User) => void;
}

export function LoginScreen({ onSignedIn }: LoginScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const handleGoogleLogin = async () => {
    setError(null);
    setSigningIn(true);
    try {
      const user = await signInWithGoogle();
      onSignedIn(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("Mengarahkan ke halaman login Google")) {
        setError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <main className="flex min-h-full w-full items-center justify-center bg-[#F7F8FC] px-6 py-12">
      <motion.section
        aria-labelledby="login-heading"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={MODAL_TRANSITION}
        className="w-full max-w-[440px] rounded-[20px] border border-[#E5E7F0] bg-white p-8 sm:p-10 shadow-[0_12px_32px_rgba(35,38,58,0.06)]"
      >
        <div className="flex items-center gap-2.5">
          <RacikLogo className="h-9 w-9 shrink-0 rounded-[10px]" />
          <span className="text-[15px] font-semibold tracking-tight text-[#23263A]">
            Racik
          </span>
        </div>

        <div className="mt-7 space-y-2.5">
          <h1
            id="login-heading"
            className="text-[24px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#23263A]"
          >
            Simpan CV dan lamaran di satu tempat
          </h1>
          <p className="text-[14px] leading-[1.6] text-[#52586E]">
            Masuk dengan akun Google untuk membuka Master Profile, Bank Jawaban,
            dan riwayat CV kamu dari perangkat mana saja.
          </p>
        </div>

        <div className="mt-8">
          {!configured ? (
            <div
              role="alert"
              className="rounded-[14px] border border-[#E8CC7D] bg-[#FFF8E1] p-4 text-left text-[13px] leading-relaxed text-[#6E5100] space-y-2"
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
              className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-[#23263A] px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-[#323650] active:bg-[#1A1C2C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4C5BD4] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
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

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-[12px] border border-[#F5C2C7] bg-[#FFF1F2] px-3.5 py-2.5 text-[13px] leading-snug text-[#9F1239]"
          >
            {error}
          </p>
        )}

        <p className="mt-5 text-[12px] leading-relaxed text-[#6B7089]">
          Halaman login Google akan terbuka di browser kamu.
        </p>
      </motion.section>
    </main>
  );
}
