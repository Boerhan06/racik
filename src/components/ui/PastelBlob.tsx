export function PastelBlobEmpty({
  variant = "documents",
}: {
  variant?: "documents" | "upload" | "answers";
}) {
  const accent =
    variant === "upload"
      ? "#CFF1E3"
      : variant === "answers"
        ? "#FFE0CF"
        : "#FFD9E6";

  return (
    <svg
      width="132"
      height="96"
      viewBox="0 0 132 96"
      fill="none"
      aria-hidden="true"
      className="mx-auto"
    >
      <path
        d="M27.5 23.5C43 8 76 6 95.5 18.5C115 31 121 59 107 75.5C93 92 52 93 30 80.5C8 68 12 39 27.5 23.5Z"
        fill="#EEF0FF"
      />
      <circle cx="98" cy="24" r="14" fill={accent} opacity="0.9" />
      <circle cx="28" cy="70" r="10" fill="#FFF1C2" opacity="0.9" />
      <rect
        x="42"
        y="24"
        width="48"
        height="54"
        rx="10"
        fill="#FFFFFF"
        stroke="#DCE0F2"
        strokeWidth="1.5"
      />
      <rect x="52" y="36" width="28" height="4" rx="2" fill="#BFC8FF" />
      <rect x="52" y="46" width="22" height="3.5" rx="1.75" fill="#E7E8F0" />
      <rect x="52" y="54" width="26" height="3.5" rx="1.75" fill="#E7E8F0" />
      <rect x="52" y="62" width="16" height="3.5" rx="1.75" fill="#CFF1E3" />
    </svg>
  );
}
