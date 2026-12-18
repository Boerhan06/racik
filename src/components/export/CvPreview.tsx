import type { CvFontId, CvLanguage, MasterProfile, TemplateId } from "@/types";
import { getLocalizedSectionTitle } from "@/lib/ats-audit";
import {
  analyzeBulletFormula,
  FORMULA_META,
  type FormulaPart,
} from "@/lib/bullet-formula";
import { orderedSectionNames } from "@/lib/parser";
import { getFontOption } from "@/lib/templates";
import { cn } from "@/lib/utils";

const FORMULA_HIGHLIGHT_MAP: Record<FormulaPart, string> = {
  verb: FORMULA_META[0].highlightClass,
  tools: FORMULA_META[1].highlightClass,
  task: FORMULA_META[2].highlightClass,
  impact: FORMULA_META[3].highlightClass,
  metric: FORMULA_META[4].highlightClass,
  plain: "",
};

const FORMULA_SECTIONS = new Set([
  "Pengalaman",
  "Proyek",
  "Organisasi",
  "Prestasi",
]);

// Catatan desain: Semua hyperlink menggunakan teks hitam (#111827) agar konsisten ATS & elegan.
const LINK_TOKEN_RE =
  /(\[[^\]]+\]\((?:https?:\/\/|mailto:)[^)]+\)|https?:\/\/[^\s|]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|vercel\.app|netlify\.app|behance\.net|dribbble\.com|kaggle\.com|coursera\.org|udemy\.com|credly\.com|dicoding\.com)\/[^\s|,;)]+)/gi;

function toHref(token: string): string {
  if (/^https?:\/\//i.test(token) || /^mailto:/i.test(token)) return token;
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(token)) return `mailto:${token}`;
  return `https://${token}`;
}

function LinkifiedText({
  text,
  disableLinks = false,
}: {
  text: string;
  disableLinks?: boolean;
}) {
  const parts: Array<{ value: string; href?: string }> = [];
  let lastIndex = 0;
  LINK_TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = LINK_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    const mdMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(raw);
    parts.push({
      value: mdMatch ? mdMatch[1] : raw,
      href: mdMatch ? toHref(mdMatch[2]) : toHref(raw),
    });
    lastIndex = match.index + raw.length;
  }
  if (lastIndex < text.length) {
    parts.push({ value: text.slice(lastIndex) });
  }
  if (disableLinks) {
    return <>{parts.map((p) => p.value).join("")}</>;
  }
  return (
    <>
      {parts.map((p, idx) =>
        p.href ? (
          <a
            key={idx}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#111827] underline decoration-[#9CA3AF] underline-offset-2 hover:decoration-[#111827]"
          >
            {p.value}
          </a>
        ) : (
          <span key={idx}>{p.value}</span>
        )
      )}
    </>
  );
}

interface CvPreviewProps {
  profile: MasterProfile;
  templateId: TemplateId;
  accentHex?: string;
  fontId?: CvFontId;
  language?: CvLanguage;
  highlightFormula?: boolean;
  className?: string;
  mini?: boolean;
}

export function CvPreview({
  profile,
  templateId,
  accentHex = "#334155",
  fontId = "serif",
  language = "en",
  highlightFormula = false,
  className,
  mini = false,
}: CvPreviewProps) {
  const sections = orderedSectionNames(profile);
  const isAcademic = templateId === "academic";
  const isCentered = templateId === "classic" || isAcademic;
  const isMinimal = templateId === "minimal";
  const isStructured = templateId === "structured";
  const isCompact = templateId === "compact" || isAcademic;
  const fontFamily = isAcademic
    ? 'Georgia, "Times New Roman", serif'
    : getFontOption(fontId).cssFamily;

  return (
    <div
      style={{ fontFamily }}
      className={cn(
        "cv-print-sheet mx-auto w-full bg-white text-[#23263A]",
        mini
          ? "p-4 text-[7px] leading-snug select-none pointer-events-none"
          : "max-w-[794px] rounded-[16px] border border-[#E7E8F0] shadow-[var(--shadow-soft)]",
        !mini && (isCompact ? "p-7 sm:p-8" : "p-8 sm:p-10"),
        className
      )}
    >
      {/* Structured top bar accent */}
      {isStructured && (
        <div
          className={cn("w-full rounded-full", mini ? "mb-2 h-1" : "mb-5 h-1.5")}
          style={{ backgroundColor: accentHex }}
        />
      )}

      {/* Header */}
      <header
        className={cn(
          mini ? "mb-2" : isCompact ? "mb-3.5" : "mb-5",
          isCentered ? "text-center" : "text-left",
          templateId === "modern" && !mini && "border-b-2 pb-3",
          templateId === "modern" && mini && "border-b pb-1.5"
        )}
        style={
          templateId === "modern"
            ? { borderColor: accentHex }
            : undefined
        }
      >
        <h1
          className={cn(
            "font-bold tracking-tight text-[#23263A]",
            mini
              ? "text-[11px]"
              : isCompact
                ? "text-[20px]"
                : "text-[23px]"
          )}
        >
          {profile.name || "NAMA LENGKAP"}
        </h1>
        {(profile.headline || profile.targetStatus) && (
          <p
            className={cn(
              "font-medium",
              isAcademic ? "text-[#374151] italic" : "text-[#4C5BD4]",
              mini ? "text-[6.5px]" : "mt-0.5 text-[11.5px]"
            )}
          >
            {[profile.headline, profile.targetStatus]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {profile.contacts.length > 0 && (
          <p
            className={cn(
              "text-[#6B7089]",
              mini ? "mt-0.5 text-[6px]" : "mt-1 text-[11.5px] leading-relaxed"
            )}
          >
            {profile.contacts.map((c, idx) => (
              <span key={idx}>
                {idx > 0 && "  |  "}
                <LinkifiedText text={c} disableLinks={mini} />
              </span>
            ))}
          </p>
        )}
      </header>

      {sections.length === 0 ? (
        <div
          className={cn(
            "text-center text-[#9398B0]",
            mini ? "py-6 text-[7px]" : "py-14 text-sm"
          )}
        >
          Belum ada isi CV.
        </div>
      ) : (
        <div className={cn(mini ? "space-y-2" : isCompact ? "space-y-3" : "space-y-4")}>
          {sections.map((sec) => {
            const entries = profile.sections[sec] ?? [];
            if (entries.length === 0) return null;

            return (
              <section key={sec} className="break-inside-avoid-page">
                <h2
                  className={cn(
                    "font-bold uppercase tracking-wider",
                    mini ? "mb-1 text-[6.5px]" : "mb-1.5 text-[11px]",
                    !isMinimal && "border-b pb-0.5"
                  )}
                  style={{
                    color:
                      templateId === "classic" || isAcademic
                        ? "#111827"
                        : accentHex,
                    borderColor: isAcademic
                      ? "#1F2937"
                      : templateId === "classic"
                        ? "#C9CDDF"
                        : `${accentHex}55`,
                  }}
                >
                  {getLocalizedSectionTitle(sec, language)}
                </h2>

                <div className={cn(mini ? "space-y-1" : isCompact ? "space-y-1.5" : "space-y-2.5")}>
                  {entries.map((entry) => {
                    const pipeIdx = entry.title.lastIndexOf("|");
                    const splitAcademic = isAcademic && pipeIdx > 0;
                    const rawLeft = splitAcademic
                      ? entry.title.slice(0, pipeIdx).trim()
                      : entry.title;
                    const rightMeta = splitAcademic
                      ? entry.title.slice(pipeIdx + 1).trim()
                      : "";
                    const dashIdx = splitAcademic ? rawLeft.indexOf(" — ") : -1;
                    const leftPrimary =
                      dashIdx > 0 ? rawLeft.slice(0, dashIdx).trim() : rawLeft;
                    const leftSub =
                      dashIdx > 0 ? rawLeft.slice(dashIdx + 3).trim() : "";

                    return (
                    <div key={entry.id}>
                      {entry.title && (
                        <div className="flex items-baseline justify-between gap-2">
                          <h3
                            className={cn(
                              "font-semibold text-[#111827]",
                              mini
                                ? "text-[7px]"
                                : isCompact
                                  ? "text-[12px]"
                                  : "text-[13px]"
                            )}
                          >
                            {leftPrimary}
                            {leftSub && (
                              <span className="font-normal text-[#374151]">
                                {" — "}
                                {leftSub}
                              </span>
                            )}
                          </h3>
                          {rightMeta && (
                            <span
                              className={cn(
                                "shrink-0 italic text-[#4B5563]",
                                mini ? "text-[6px]" : "text-[11px]"
                              )}
                            >
                              <LinkifiedText text={rightMeta} disableLinks={mini} />
                            </span>
                          )}
                        </div>
                      )}

                      {sec === "Ringkasan" ? (
                        <div
                          className={cn(
                            "text-justify text-[#2D3148]",
                            mini
                              ? "space-y-0.5 text-[6.5px]"
                              : isCompact
                                ? "space-y-1 text-[11.5px] leading-relaxed"
                                : "space-y-1 text-[12.5px] leading-relaxed"
                          )}
                        >
                          {entry.bullets.map((b) => (
                            <p key={b.id}>{b.text}</p>
                          ))}
                        </div>
                      ) : sec === "Skill" ? (
                        <div
                          className={cn(
                            "text-justify text-[#2D3148]",
                            mini
                              ? "space-y-0.5 text-[6.5px]"
                              : isCompact
                                ? "space-y-0.5 text-[11.5px] leading-relaxed"
                                : "space-y-1 text-[12.5px] leading-relaxed"
                          )}
                        >
                          {entry.bullets
                            .filter((b) => b.text.includes(":"))
                            .map((b) => {
                              const [label, ...rest] = b.text.split(":");
                              return (
                                <p key={b.id}>
                                  <span className="font-semibold text-[#23263A]">
                                    {label.trim()}:
                                  </span>{" "}
                                  {rest.join(":").trim()}
                                </p>
                              );
                            })}
                          {entry.bullets.some((b) => !b.text.includes(":")) && (
                            <p>
                              {entry.bullets
                                .filter((b) => !b.text.includes(":"))
                                .map((b) => b.text)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                      ) : (
                        <ul
                          className={cn(
                            "list-disc text-justify text-[#2D3148]",
                            mini
                              ? "mt-0.5 space-y-0.5 pl-2.5 text-[6.5px]"
                              : isCompact
                                ? "mt-0.5 space-y-0.5 pl-4 text-[11.5px] leading-snug"
                                : "mt-1 space-y-0.5 pl-4 text-[12.5px] leading-relaxed"
                          )}
                        >
                          {entry.bullets.map((b) => {
                            if (
                              highlightFormula &&
                              !mini &&
                              FORMULA_SECTIONS.has(sec)
                            ) {
                              const analysis = analyzeBulletFormula(b.text);
                              return (
                                <li key={b.id}>
                                  {analysis.segments.map((seg, sIdx) =>
                                    seg.part === "plain" ? (
                                      <span key={sIdx}>{seg.text}</span>
                                    ) : (
                                      <mark
                                        key={sIdx}
                                        className={FORMULA_HIGHLIGHT_MAP[seg.part]}
                                      >
                                        {seg.text}
                                      </mark>
                                    )
                                  )}
                                </li>
                              );
                            }
                            return (
                              <li key={b.id}>
                                <LinkifiedText text={b.text} disableLinks={mini} />
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
