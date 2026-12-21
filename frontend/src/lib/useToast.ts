"use client";

import { useCallback, useState } from "react";

export type ToastState = { message: string; tone: "ok" | "error" } | null;

export function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const show = useCallback((message: string, tone: "ok" | "error" = "ok") => setToast({ message, tone }), []);
  const close = useCallback(() => setToast(null), []);
  return { toast, show, close };
}
