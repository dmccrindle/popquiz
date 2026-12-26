"use client";

import { dayNumber, dayToDate, FeaturedTheme, formatDay, themeRange } from "@/lib/featured";

const PADDING_DAYS = 14;

/** First-of-month markers between two days, thinned so labels don't collide. */
function monthTicks(start: number, end: number): { day: number; label: string }[] {
  const ticks: { day: number; label: string }[] = [];
  const first = dayToDate(start);
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  for (;;) {
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
    const day = dayNumber(`${year}-${String(month).padStart(2, "0")}-01`);
    if (day === null || day > end) break;
    const label = new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
      month: "short",
      ...(month === 1 && { year: "numeric" }),
      timeZone: "UTC",
    });
    ticks.push({ day, label });
  }
  const step = Math.ceil(ticks.length / 12);
  return ticks.filter((_, i) => i % step === 0);
}

export default function FeaturedTimeline({
  themes,
  today,
  selected,
  onSelect,
}: {
  themes: FeaturedTheme[];
  today: number;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  const bars = themes.flatMap((theme, index) => {
    const range = themeRange(theme);
    return range ? [{ theme, index, ...range }] : [];
  });
  if (bars.length === 0) return null;

  const start = Math.min(today, ...bars.map((b) => b.start)) - PADDING_DAYS;
  const end = Math.max(today, ...bars.map((b) => b.end)) + PADDING_DAYS;
  const percent = (days: number) => `${(days / (end - start + 1)) * 100}%`;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 overflow-x-auto">
      <div className="relative min-w-[560px] pt-6 pb-1">
        {monthTicks(start, end).map((tick) => (
          <div
            key={tick.day}
            className="absolute inset-y-0 border-l border-white/10 pl-1 text-[10px] text-white/40 whitespace-nowrap"
            style={{ left: percent(tick.day - start) }}
          >
            {tick.label}
          </div>
        ))}
        <div className="relative space-y-1.5">
          {bars.map((b) => (
            <div key={b.index} className="relative h-6">
              <button
                onClick={() => onSelect(b.index)}
                title={`${b.theme.name || b.theme.id}: ${formatDay(b.start)} – ${formatDay(b.end)}`}
                className={`absolute inset-y-0 rounded-md min-w-[4px] ${
                  selected === b.index ? "ring-2 ring-white" : "hover:brightness-125"
                }`}
                style={{
                  left: percent(b.start - start),
                  width: percent(b.end - b.start + 1),
                  background: b.theme.color || "#AA44FF",
                }}
              >
                <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-white whitespace-nowrap [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
                  {b.theme.name || b.theme.id}
                </span>
              </button>
            </div>
          ))}
        </div>
        <div
          className="absolute inset-y-0 border-l-2 border-amber-400 pointer-events-none"
          style={{ left: percent(today - start + 0.5) }}
        >
          <span className="absolute top-2.5 left-1 text-[10px] font-bold text-amber-400">Today</span>
        </div>
      </div>
    </div>
  );
}
