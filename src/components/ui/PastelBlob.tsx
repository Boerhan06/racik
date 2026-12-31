export function PastelBlobEmpty({
  variant = "documents",
}: {
  variant?: "documents" | "upload" | "answers";
}) {
  const accent = variant === "upload" ? "#6D28D9" : "#7C3AED";

  return (
    <svg
      width="112"
      height="84"
      viewBox="0 0 112 84"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      <rect x="28" y="14" width="56" height="62" rx="10" fill="#F3EEF9" />
      <rect
        x="34"
        y="10"
        width="50"
        height="58"
        rx="10"
        fill="#FFFFFF"
        stroke="#D8C7F3"
        strokeWidth="1.5"
      />
      <rect x="44" y="24" width="30" height="4.5" rx="2.25" fill={accent} />
      <rect x="44" y="35" width="24" height="3.5" rx="1.75" fill="#E6DDF2" />
      <rect x="44" y="43" width="28" height="3.5" rx="1.75" fill="#E6DDF2" />
      <rect x="44" y="51" width="18" height="3.5" rx="1.75" fill="#D8C7F3" />
    </svg>
  );
}
