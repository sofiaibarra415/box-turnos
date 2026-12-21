"use client";

import { dayChip } from "@/lib/dates";

export function DayPicker({ days, selected, onSelect, counts }: {
  days: string[];
  selected: string;
  onSelect: (day: string) => void;
  counts?: Record<string, number>;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="tablist" aria-label="Elegí el día">
      {days.map((day) => {
        const { weekday, day: number } = dayChip(day);
        const active = day === selected;
        const empty = counts && !counts[day];
        return (
          <button
            key={day}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(day)}
            className={`flex min-w-16 flex-col items-center rounded-2xl px-3 py-3 transition ${
              active
                ? "bg-fuchsia text-white shadow-[0_8px_24px_-10px_rgba(216,26,103,0.7)]"
                : "bg-white text-burgundy border border-line hover:border-fuchsia/40"
            } ${empty && !active ? "opacity-50" : ""}`}
          >
            <span className="text-xs uppercase tracking-wider">{weekday}</span>
            <span className="font-display text-2xl font-extrabold leading-tight">{number}</span>
          </button>
        );
      })}
    </div>
  );
}
