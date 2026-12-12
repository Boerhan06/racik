import type { MasterProfile, TemplateId } from "@/types";
import { orderedSectionNames } from "@/lib/parser";
import { cn } from "@/lib/utils";

interface CvPreviewProps {
  profile: MasterProfile;
  templateId: TemplateId;
  className?: string;
}

export function CvPreview({ profile, templateId, className }: CvPreviewProps) {
  const isModern = templateId === "modern";
  const sections = orderedSectionNames(profile);

  return (
    <div
      className={cn(
        "cv-print-sheet mx-auto w-full max-w-[794px] rounded-lg border border-stone-200 bg-white p-8 sm:p-10 text-stone-900 shadow-sm",
        isModern ? "font-sans" : "font-[Calibri,system-ui,sans-serif]",
        className
      )}
    >
      {/* Header */}
      <header
        className={cn(
          "mb-5",
          isModern
            ? "border-b-2 border-teal-700 pb-3 text-left"
            : "text-center"
        )}
      >
        <h1
          className={cn(
            "font-bold tracking-tight text-stone-950",
            isModern ? "text-2xl" : "text-[22px]"
          )}
        >
          {profile.name || "NAMA LENGKAP"}
        </h1>
        {profile.contacts.length > 0 && (
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            {profile.contacts.join("  |  ")}
          </p>
        )}
      </header>

      {sections.length === 0 ? (
        <div className="py-12 text-center text-sm text-stone-400">
          Master Profile masih kosong. Isi data di tab Master Profile atau impor
          dokumen CV lama terlebih dahulu.
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec) => {
            const entries = profile.sections[sec] ?? [];
            if (entries.length === 0) return null;

            return (
              <section key={sec} className="break-inside-avoid-page">
                <h2
                  className={cn(
                    "mb-2 border-b pb-0.5 text-xs font-bold uppercase tracking-wider",
                    isModern
                      ? "border-teal-700/40 text-teal-800"
                      : "border-stone-400 text-stone-900"
                  )}
                >
                  {sec}
                </h2>

                <div className="space-y-2.5">
                  {entries.map((entry) => (
                    <div key={entry.id}>
                      {entry.title && (
                        <h3 className="text-[13px] font-semibold text-stone-900">
                          {entry.title}
                        </h3>
                      )}

                      {sec === "Ringkasan" ? (
                        <div className="space-y-1 text-[12.5px] leading-relaxed text-stone-800">
                          {entry.bullets.map((b) => (
                            <p key={b.id}>{b.text}</p>
                          ))}
                        </div>
                      ) : sec === "Skill" ? (
                        <div className="space-y-1 text-[12.5px] leading-relaxed text-stone-800">
                          {entry.bullets
                            .filter((b) => b.text.includes(":"))
                            .map((b) => {
                              const [label, ...rest] = b.text.split(":");
                              return (
                                <p key={b.id}>
                                  <span className="font-semibold text-stone-900">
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
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12.5px] leading-relaxed text-stone-800">
                          {entry.bullets.map((b) => (
                            <li key={b.id}>{b.text}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
