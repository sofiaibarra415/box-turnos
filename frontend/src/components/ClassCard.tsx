"use client";

import type { ClassView } from "@/lib/api";
import { timeOf } from "@/lib/dates";

type Props = {
  item: ClassView;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  showDate?: string;
  /** The class already started: shown faded. */
  past?: boolean;
};

/** One class: time, name, coach and how many spots are left. */
export function ClassCard({ item, action, footer, showDate, past }: Props) {
  const full = item.spotsLeft === 0;
  const few = !full && item.spotsLeft <= 3;
  const filled = Math.min(100, Math.round((item.booked / item.capacity) * 100));

  const badge = item.bookedByMe
    ? { text: "Tenés tu lugar", className: "bg-fuchsia text-white" }
    : full
      ? { text: "Completa", className: "bg-burgundy text-cream" }
      : few
        ? { text: item.spotsLeft === 1 ? "Queda 1 lugar" : `Quedan ${item.spotsLeft} lugares`, className: "bg-orange text-white" }
        : { text: `${item.spotsLeft} lugares libres`, className: "bg-pistachio text-burgundy-deep" };

  return (
    <article
      className={`rounded-3xl border bg-white p-5 sm:p-6 transition ${
        item.bookedByMe ? "border-fuchsia/50 ring-4 ring-peony/60" : "border-line"
      } ${past ? "opacity-55" : ""}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <div className="sm:w-24 shrink-0">
          {showDate && <p className="text-xs uppercase tracking-wider text-muted">{showDate}</p>}
          <p className="font-display text-3xl font-extrabold text-burgundy leading-none">{timeOf(item.startsAt)}</p>
          <p className="mt-1 text-xs text-muted">{item.durationMinutes} min</p>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-semibold text-ink">{item.name}</h3>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>{badge.text}</span>
          </div>
          <p className="mt-1 text-sm text-muted">Coach {item.coach}</p>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 max-w-56 rounded-full bg-peony-soft overflow-hidden" aria-hidden>
              <div
                className={`h-full rounded-full ${full ? "bg-burgundy" : few ? "bg-orange" : "bg-fuchsia"}`}
                style={{ width: `${filled}%` }}
              />
            </div>
            <span className="text-xs text-muted">
              {item.booked}/{item.capacity}
            </span>
          </div>
        </div>

        {action && <div className="sm:ml-auto shrink-0">{action}</div>}
      </div>
      {footer}
    </article>
  );
}
