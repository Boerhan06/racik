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
  "inline-flex items-center justify-center gap-2 rounded-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFC8FF] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[#BFC8FF] text-[#23263A] hover:bg-[#AAB6FF] shadow-[0_8px_20px_-6px_rgba(35,44,118,0.45),0_2px_6px_-1px_rgba(20,23,42,0.18)]",
        secondary:
          "bg-white text-[#23263A] border border-[#E7E8F0] shadow-[var(--shadow-control)] hover:bg-[#F2F3F9] hover:border-[#D7DAEA]",
        ghost: "text-[#6B7089] hover:bg-[#F2F3F9] hover:text-[#23263A]",
        soft: "bg-[#EEF0FF] text-[#4C5BD4] hover:bg-[#E1E5FF]",
        danger: "bg-[#F9C6CF]/55 text-[#8A1F3A] hover:bg-[#F9C6CF]/85",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-5 text-sm font-semibold",
        icon: "h-8 w-8 p-0",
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
        "flex h-10 w-full rounded-[12px] border border-[#E7E8F0] bg-white px-3.5 py-2 text-sm text-[#23263A] placeholder:text-[#9398B0] shadow-[0_1px_3px_0_rgba(20,23,42,0.08)] transition-colors focus:border-[#AAB6FF] focus:outline-none focus:ring-3 focus:ring-[#BFC8FF]/45 disabled:bg-[#F2F3F9]",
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
        "flex w-full rounded-[12px] border border-[#E7E8F0] bg-white px-3.5 py-2.5 text-sm text-[#23263A] placeholder:text-[#9398B0] shadow-[0_1px_3px_0_rgba(20,23,42,0.08)] transition-colors focus:border-[#AAB6FF] focus:outline-none focus:ring-3 focus:ring-[#BFC8FF]/45 disabled:bg-[#F2F3F9]",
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
        "rounded-[16px] border border-[#E7E8F0] bg-white shadow-[var(--shadow-soft)] transition-shadow duration-200",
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
    neutral: "bg-[#F2F3F9] text-[#6B7089]",
    lavender: "bg-[#EEF0FF] text-[#4C5BD4]",
    mint: "bg-[#CFF1E3] text-[#1F6B50]",
    peach: "bg-[#FFE0CF] text-[#8A3D1C]",
    pink: "bg-[#FFD9E6] text-[#8A1F4A]",
    butter: "bg-[#FFF1C2] text-[#7A5B00]",
    rose: "bg-[#F9C6CF] text-[#8A1F3A]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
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
    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
      <motion.button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        whileTap={{ scale: 0.94 }}
        transition={SNAPPY_SPRING}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors cursor-pointer",
          checked ? "justify-end bg-[#BFC8FF]" : "justify-start bg-[#E7E8F0]"
        )}
      >
        <motion.span
          layout
          transition={SNAPPY_SPRING}
          className="inline-block h-4 w-4 rounded-full bg-white shadow-[0_2px_5px_rgba(20,23,42,0.28)]"
        />
      </motion.button>
      {label && <span className="text-sm text-[#23263A]">{label}</span>}
    </label>
  );
}
