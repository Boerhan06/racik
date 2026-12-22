"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Cloud, Loader2, ShieldCheck } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import {
  DESKTOP_OAUTH_REDIRECT,
  isSupabaseConfigured,
  signInWithGoogle,
} from "@/lib/supabase";
import { MODAL_TRANSITION } from "@/lib/motion";
import { RacikLogo } from "@/components/ui/RacikLogo";
import { Badge, Button, Card } from "@/components/ui/primitives";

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
    <div className="flex min-h-full w-full items-center justify-center bg-[#F7F8FC] p-6">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={MODAL_TRANSITION}
        className="w-full max-w-md"
      >
        <Card className="p-8 space-y-6 text-center">
          <div className="flex flex-col items-center space-y-3">
            <RacikLogo className="h-14 w-14 rounded-2xl shadow-sm" />
            <div className="flex items-center gap-2">
              <Badge tone="lavender">
                <Cloud className="mr-1 h-3 w-3" />
                Cloud Sync
              </Badge>
              <Badge tone="mint">
                <ShieldCheck className="mr-1 h-3 w-3" />
                Data Terisolasi RLS
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#23263A]">
              Masuk ke Racik
            </h1>
            <p className="text-xs leading-relaxed text-[#6B7089]">
              Gunakan akun Google kamu untuk menyimpan Master Profile, Brankas,
              Bank Jawaban, dan Riwayat CV secara aman di cloud.
            </p>
          </div>

          {!configured ? (
            <div className="rounded-2xl border border-[#F3D78B] bg-[#FFF8E1] p-4 text-left text-xs leading-relaxed text-[#7A5B00] space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Supabase belum dikonfigurasi
              </div>
              <p>
                Salin <code>.env.example</code> menjadi <code>.env</code> lalu
                isi <code>VITE_SUPABASE_URL</code> dan{" "}
                <code>VITE_SUPABASE_ANON_KEY</code> dari Supabase Dashboard.
              </p>
              <p className="text-[11px] opacity-90">
                Tambahkan Redirect URL:{" "}
                <code>{DESKTOP_OAUTH_REDIRECT}</code> dan jalankan{" "}
                <code>supabase/schema.sql</code>.
              </p>
            </div>
          ) : (
            <Button
              className="w-full justify-center py-2.5 text-sm"
              disabled={signingIn}
              onClick={() => void handleGoogleLogin()}
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menunggu login Google di browser...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.2 14.69 3.3 12.17 3.3 7.21 3.3 3.2 7.31 3.2 12.28s4.01 8.98 8.97 8.98c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.14-1.39z"
                    />
                  </svg>
                  Masuk dengan Google
                </>
              )}
            </Button>
          )}

          {error && (
            <p className="rounded-xl bg-[#FFE4E6] px-3.5 py-2.5 text-xs text-[#9F1239]">
              {error}
            </p>
          )}

          <p className="text-[11px] text-[#9398B0]">
            Login dibuka melalui browser sistem (PKCE) agar aman & didukung
            resmi oleh Google.
          </p>
        </Card>
      </motion.div>
    </div>
  );
}
