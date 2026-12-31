"use client";

import type {
  HTMLAttributes,
  InputHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cva, type VariantProps } from "class-variance-authority";
import { SNAPPY_SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[#6D28D9] text-white hover:bg-[#5B21B6] shadow-[0_6px_16px_-6px_rgba(109,40,217,0.55)]",
        secondary:
          "bg-white text-[#1B0F2E] border border-[#E6DDF2] shadow-[var(--shadow-control)] hover:bg-[#F3EEF9] hover:border-[#CBBBE8]",
        ghost: "text-[#5C4D73] hover:bg-[#F3EEF9] hover:text-[#1B0F2E]",
        soft: "bg-[#F3EEF9] text-[#6D28D9] border border-[#E6DDF2] hover:bg-[#E9E0F7]",
        danger:
          "bg-white text-[#6D28D9] border border-[#6D28D9]/40 hover:bg-[#6D28D9] hover:text-white",
      },
      size: {
        sm: "min-h-[36px] md:min-h-0 h-9 md:h-8 px-3 text-xs",
        md: "min-h-[44px] md:min-h-0 h-11 md:h-10 px-4 text-sm",
        lg: "min-h-[48px] h-12 px-5 text-sm font-semibold",
        icon: "h-10 w-10 md:h-8 md:w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends Omit<HTMLMotionProps<"button">, "ref">,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  type = "button",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.02 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={SNAPPY_SPRING}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-11 md:h-10 w-full rounded-[10px] border border-[#E6DDF2] bg-white px-3.5 py-2 text-sm text-[#1B0F2E] placeholder:text-[#8677A1] shadow-[var(--shadow-control)] transition-colors focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/20 disabled:bg-[#F3EEF9]",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "flex w-full rounded-[10px] border border-[#E6DDF2] bg-white px-3.5 py-2.5 text-sm text-[#1B0F2E] placeholder:text-[#8677A1] shadow-[var(--shadow-control)] transition-colors focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/20 disabled:bg-[#F3EEF9]",
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[14px] border border-[#E6DDF2] bg-white shadow-[var(--shadow-soft)] transition-all duration-150",
        className
      )}
      {...props}
    />
  );
}

export type BadgeTone =
  | "neutral"
  | "lavender"
  | "mint"
  | "peach"
  | "pink"
  | "butter"
  | "rose";

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-[#FAF8FD] text-[#5C4D73] border border-[#E6DDF2]",
    lavender: "bg-[#6D28D9] text-white",
    mint: "bg-[#F3EEF9] text-[#6D28D9] border border-[#E6DDF2]",
    peach: "bg-[#F3EEF9] text-[#6D28D9] border border-[#D8C7F3]",
    pink: "bg-white text-[#6D28D9] border border-[#6D28D9]/35",
    butter: "bg-[#F3EEF9] text-[#7C3AED] border border-[#E6DDF2]",
    rose: "bg-white text-[#5B21B6] border border-[#6D28D9]/50 font-semibold",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <label className="inline-flex min-h-[44px] md:min-h-0 items-center gap-2.5 cursor-pointer select-none">
      <motion.button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        whileTap={{ scale: 0.94 }}
        transition={SNAPPY_SPRING}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer",
          checked ? "justify-end bg-[#6D28D9]" : "justify-start bg-[#E6DDF2]"
        )}
      >
        <motion.span
          layout
          transition={SNAPPY_SPRING}
          className="inline-block h-4 w-4 rounded-full bg-white shadow-[0_1px_4px_rgba(27,15,46,0.28)]"
        />
      </motion.button>
      {label && <span className="text-sm text-[#1B0F2E]">{label}</span>}
    </label>
  );
}
