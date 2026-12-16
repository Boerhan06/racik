"use client";

import { motion } from "framer-motion";
import { Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("skeleton-shimmer rounded-[10px]", className)} />;
}

/**
 * Kerangka loading bergaya kartu rak e-commerce (shadow berlapis + shimmer halus)
 * dipakai pada halaman Lowongan & Brankas Diri.
 */
export function ShelfSkeletonGrid({
  count = 8,
  gridClass = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  gridClass?: string;
}) {
  return (
    <div
      className={gridClass}
      aria-busy="true"
      aria-label="Memuat data..."
    >
      {Array.from({ length: count }).map((_, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: Math.min(idx * 0.035, 0.25) }}
        >
          <Card className="flex h-full flex-col overflow-hidden">
            {/* Header Tint Skeleton */}
            <div className="flex items-center justify-between bg-[#F2F3F9] px-4 py-4">
              <SkeletonBlock className="h-10 w-10 rounded-[12px] shadow-[var(--shadow-control)]" />
              <div className="flex items-center gap-1.5">
                <SkeletonBlock className="h-5 w-16 rounded-full" />
                <SkeletonBlock className="h-5 w-14 rounded-full" />
              </div>
            </div>

            {/* Body Skeleton */}
            <div className="flex flex-1 flex-col justify-between p-4 space-y-3.5">
              <div className="space-y-2.5">
                <SkeletonBlock className="h-4 w-5/6" />
                <SkeletonBlock className="h-4 w-2/3" />
                <div className="pt-1 space-y-1.5">
                  <SkeletonBlock className="h-3 w-1/2" />
                  <SkeletonBlock className="h-3 w-2/5" />
                </div>
                <SkeletonBlock className="h-5 w-28 rounded-full" />
              </div>

              <div className="flex items-center justify-between border-t border-[#F2F3F9] pt-3">
                <SkeletonBlock className="h-3 w-16" />
                <SkeletonBlock className="h-3 w-20" />
              </div>
            </div>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

/**
 * Kerangka loading awal saat aplikasi memuat data dari SQLite/localStorage.
 */
export function AppLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat Racik...">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-8 w-44" />
        <div className="flex gap-2">
          <SkeletonBlock className="h-10 w-28 rounded-[12px]" />
          <SkeletonBlock className="h-10 w-32 rounded-[12px]" />
        </div>
      </div>
      <Card className="p-5 space-y-3">
        <SkeletonBlock className="h-10 w-full rounded-[12px]" />
        <div className="flex gap-2">
          <SkeletonBlock className="h-6 w-20 rounded-full" />
          <SkeletonBlock className="h-6 w-24 rounded-full" />
          <SkeletonBlock className="h-6 w-20 rounded-full" />
        </div>
      </Card>
      <ShelfSkeletonGrid count={6} />
    </div>
  );
}
