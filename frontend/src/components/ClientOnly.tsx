"use client";

import { useAuth } from "@/lib/auth";
import { SkeletonList } from "./ui";

/**
 * Renders its children only in the browser, once the saved session has been read.
 * Pages that depend on "today" or on who is signed in go inside it.
 */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const { ready } = useAuth();
  return ready ? children : <div className="mt-8"><SkeletonList /></div>;
}
