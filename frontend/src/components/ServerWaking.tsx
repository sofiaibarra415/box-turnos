"use client";

import { useSyncExternalStore } from "react";
import { serverStatus } from "@/lib/serverStatus";

/** A notice shown while the API is waking up from its free-plan sleep. */
export function ServerWaking() {
  const waking = useSyncExternalStore(serverStatus.subscribe, serverStatus.isWaking, serverStatus.isWakingOnServer);
  if (!waking) {
    return null;
  }
  return (
    <div role="status" className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-4">
      <div className="flex items-start gap-3 rounded-2xl border border-pistachio bg-pistachio-soft px-4 py-3 text-sm text-ink">
        <span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-burgundy" />
        <p>
          <strong className="font-semibold">Despertando el servidor.</strong> Está en un plan gratuito que se
          apaga cuando nadie lo usa, así que la primera carga puede tardar hasta un minuto.
        </p>
      </div>
    </div>
  );
}
