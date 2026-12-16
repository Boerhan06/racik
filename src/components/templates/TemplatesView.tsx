"use client";

import { motion } from "framer-motion";
import { Check, Download, Type } from "lucide-react";
import type { CvStyleConfig, MasterProfile } from "@/types";
import {
  CARD_HOVER,
  CARD_TAP,
  SNAPPY_SPRING,
  staggerContainer,
  staggerItem,
} from "@/lib/motion";
import {
  CV_ACCENT_SWATCHES,
  CV_FONTS,
  CV_TEMPLATES,
} from "@/lib/templates";
import { CvPreview } from "@/components/export/CvPreview";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface TemplatesViewProps {
  profile: MasterProfile;
  styleConfig: CvStyleConfig;
  onStyleChange: (next: CvStyleConfig) => void;
  onOpenExport: () => void;
}

export function TemplatesView({
  profile,
  styleConfig,
  onStyleChange,
  onOpenExport,
}: TemplatesViewProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-semibold tracking-tight text-[#23263A]">
            Template
          </h1>
          <Badge tone="lavender">A4 · ATS</Badge>
        </div>

        <Button size="lg" onClick={onOpenExport}>
          <Download className="h-4 w-4" strokeWidth={1.5} />
          Export
        </Button>
      </div>

      {/* Kontrol Warna & Font dengan shared layoutId */}
      <Card className="p-5">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#6B7089]">
              Warna Aksen
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {CV_ACCENT_SWATCHES.map((sw) => {
                const selected = styleConfig.accentHex === sw.printHex;
                return (
                  <motion.button
                    key={sw.id}
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    transition={SNAPPY_SPRING}
                    onClick={() =>
                      onStyleChange({ ...styleConfig, accentHex: sw.printHex })
                    }
                    title={sw.name}
                    className={`relative flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? "border-[#4C5BD4] text-[#23263A]"
                        : "border-[#E7E8F0] bg-white text-[#6B7089] hover:bg-[#F7F7FB]"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="accent-swatch-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-full bg-[#EEF0FF]"
                      />
                    )}
                    <span
                      className="relative z-10 flex h-4 w-4 items-center justify-center rounded-full border border-black/10"
                      style={{ backgroundColor: sw.pastelHex }}
                    >
                      {selected && (
                        <Check
                          className="h-2.5 w-2.5 text-[#23263A]"
                          strokeWidth={2.5}
                        />
                      )}
                    </span>
                    <span className="relative z-10">
                      {sw.name.split(" ")[0]}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7089]">
              <Type className="h-3.5 w-3.5" strokeWidth={1.5} />
              Font
            </label>
            <div className="flex flex-wrap gap-2">
              {CV_FONTS.map((f) => {
                const active = styleConfig.fontId === f.id;
                return (
                  <motion.button
                    key={f.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={SNAPPY_SPRING}
                    onClick={() =>
                      onStyleChange({ ...styleConfig, fontId: f.id })
                    }
                    style={{ fontFamily: f.cssFamily }}
                    className={`relative rounded-[12px] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-[#4C5BD4] text-[#4C5BD4]"
                        : "border-[#E7E8F0] bg-white text-[#23263A] hover:bg-[#F7F7FB]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="font-active-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 rounded-[11px] bg-[#EEF0FF]"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Galeri 6 Template dengan Staggered Entrance */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {CV_TEMPLATES.map((tpl) => {
          const active = styleConfig.templateId === tpl.id;
          return (
            <motion.div
              key={tpl.id}
              layout
              variants={staggerItem}
              whileHover={CARD_HOVER}
              whileTap={CARD_TAP}
              transition={SNAPPY_SPRING}
            >
              <Card
                className={`flex h-full flex-col overflow-hidden transition-all ${
                  active
                    ? "ring-2 ring-[#4C5BD4] shadow-[var(--shadow-float)]"
                    : "hover:border-[#C9D0F0] hover:shadow-[var(--shadow-hover)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onStyleChange({ ...styleConfig, templateId: tpl.id })
                  }
                  className="relative h-64 overflow-hidden bg-[#F2F3F9] p-4 text-left cursor-pointer"
                >
                  <div className="h-full overflow-hidden rounded-[10px] border border-[#E7E8F0] bg-white shadow-[var(--shadow-control)]">
                    <CvPreview
                      profile={profile}
                      templateId={tpl.id}
                      accentHex={styleConfig.accentHex}
                      fontId={styleConfig.fontId}
                      language={styleConfig.language ?? "en"}
                      mini
                    />
                  </div>
                  {active && (
                    <motion.span
                      layoutId="template-active-badge"
                      transition={SNAPPY_SPRING}
                      className="absolute right-5 top-5 inline-flex items-center gap-1 rounded-full bg-[#BFC8FF] px-2.5 py-1 text-[11px] font-semibold text-[#23263A] shadow-xs"
                    >
                      <Check className="h-3 w-3" strokeWidth={2.25} />
                      Aktif
                    </motion.span>
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#23263A]">
                      {tpl.name}
                    </h3>
                    <Badge tone={active ? "lavender" : "neutral"}>
                      {tpl.badge}
                    </Badge>
                  </div>

                  <Button
                    size="sm"
                    variant={active ? "primary" : "secondary"}
                    className="w-full"
                    onClick={() => {
                      onStyleChange({ ...styleConfig, templateId: tpl.id });
                      if (active) onOpenExport();
                    }}
                  >
                    {active ? "Export" : "Pakai"}
                  </Button>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
