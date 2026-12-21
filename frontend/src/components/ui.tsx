"use client";

import { useEffect } from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost";
  busy?: boolean;
};

export function Button({ variant = "primary", busy, className = "", children, disabled, ...rest }: ButtonProps) {
  const styles = {
    primary: "bg-burgundy text-cream hover:bg-burgundy-deep",
    outline: "border border-burgundy/25 text-burgundy hover:bg-peony-soft",
    ghost: "text-burgundy hover:bg-peony-soft",
  }[variant];
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {busy ? "Un momento..." : children}
    </button>
  );
}

export function Field({ label, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
      <input
        {...rest}
        className="mt-2 block w-full rounded-2xl border border-line bg-white px-4 py-3 text-ink outline-none transition focus:border-fuchsia focus:ring-4 focus:ring-peony/60"
      />
    </label>
  );
}

/** A message at the bottom of the screen that hides itself after a few seconds. */
export function Toast({ message, tone, onClose }: { message: string; tone: "ok" | "error"; onClose: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(id);
  }, [message, onClose]);
  return (
    <div
      role="status"
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-6 py-3 text-sm font-semibold shadow-lg ${
        tone === "ok" ? "bg-burgundy text-cream" : "bg-orange text-white"
      }`}
    >
      {message}
    </div>
  );
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <p className="font-display text-xl font-semibold text-burgundy">{title}</p>
      {text && <p className="mt-2 text-sm text-muted">{text}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function SkeletonList() {
  return (
    <div className="space-y-4" aria-label="Cargando">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 rounded-3xl bg-peony-soft animate-pulse" />
      ))}
    </div>
  );
}
