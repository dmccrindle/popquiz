"use client";

import { useState } from "react";
import { useAdminAuth } from "./AdminAuthGate";
import { useToast } from "./Toast";
import {
  dayNumber,
  dayToDate,
  FeaturedTheme,
  FeaturedVideo,
  formatDay,
  ICON_SUGGESTIONS,
  LIMITS,
  parseBulkVideos,
  parseYear,
  themeRange,
} from "@/lib/featured";

const DEFAULT_LENGTH_DAYS = 14;
const BUILT_IN_IDS = ["theme_christmas", "theme_halloween", "theme_summer"];

const smallButton =
  "px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-white/70 hover:text-white hover:border-white/30 transition-colors disabled:opacity-40 disabled:pointer-events-none";

function idFromName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `theme_${slug}`;
}

export default function FeaturedThemeEditor({
  theme,
  others,
  idFollowsName,
  onChange,
}: {
  theme: FeaturedTheme;
  others: FeaturedTheme[];
  /** True for themes not saved yet, whose ID can still track the name. */
  idFollowsName: boolean;
  onChange: (patch: Partial<FeaturedTheme>) => void;
}) {
  const latest = others
    .flatMap((t) => {
      const range = themeRange(t);
      return range ? [{ name: t.name || t.id, end: range.end }] : [];
    })
    .sort((a, b) => b.end - a.end)[0];

  function changeName(name: string) {
    const tracking = idFollowsName && theme.id === idFromName(theme.name);
    onChange(tracking ? { name, id: idFromName(name) } : { name });
  }

  function startAfterLatest() {
    const start = latest.end + 1;
    const end = dayNumber(theme.ends);
    onChange({
      starts: dayToDate(start),
      ends: end !== null && end >= start ? theme.ends : dayToDate(start + DEFAULT_LENGTH_DAYS - 1),
    });
  }

  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={`Name (${theme.name.length}/${LIMITS.nameLength})`}>
          <input
            className="admin-input"
            value={theme.name}
            placeholder="Valentine's"
            onChange={(e) => changeName(e.target.value)}
          />
        </Field>
        <Field
          label="ID"
          hint={
            BUILT_IN_IDS.includes(theme.id.trim())
              ? "Replaces the built-in theme with this ID."
              : undefined
          }
        >
          <input
            className="admin-input font-mono"
            value={theme.id}
            placeholder="theme_valentines"
            onChange={(e) => onChange({ id: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description (optional)">
            <input
              className="admin-input"
              value={theme.description}
              placeholder="The biggest songs of the year"
              onChange={(e) => onChange({ description: e.target.value })}
            />
          </Field>
        </div>

        <div>
          <Field label="Icon (SF Symbol name)">
            <input
              className="admin-input"
              value={theme.icon}
              placeholder="sparkles"
              autoCapitalize="none"
              onChange={(e) => onChange({ icon: e.target.value })}
            />
          </Field>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {ICON_SUGGESTIONS.map((icon) => (
              <button
                key={icon}
                onClick={() => onChange({ icon })}
                className={`px-2 py-1 rounded-md text-[11px] ${
                  theme.icon === icon
                    ? "bg-accent-pink/30 text-white"
                    : "bg-white/5 text-white/50 hover:text-white"
                }`}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>
        <Field label="Colour" hint="Blank uses the app's default purple.">
          <div className="flex gap-2">
            <input
              type="color"
              aria-label="Pick colour"
              className="h-10 w-12 shrink-0 rounded-lg bg-transparent cursor-pointer"
              value={/^#[0-9a-f]{6}$/i.test(theme.color) ? theme.color : "#aa44ff"}
              onChange={(e) => onChange({ color: e.target.value.toUpperCase() })}
            />
            <input
              className="admin-input font-mono"
              aria-label="Colour hex"
              value={theme.color}
              placeholder="#AA44FF"
              onChange={(e) => onChange({ color: e.target.value })}
            />
          </div>
        </Field>

        <Field label="Starts">
          <input
            type="date"
            className="admin-input"
            value={theme.starts}
            onChange={(e) => onChange({ starts: e.target.value })}
          />
        </Field>
        <Field label="Ends (inclusive)">
          <input
            type="date"
            className="admin-input"
            value={theme.ends}
            min={theme.starts || undefined}
            onChange={(e) => onChange({ ends: e.target.value })}
          />
        </Field>
      </div>
      {latest && (
        <button onClick={startAfterLatest} className={smallButton}>
          Start {formatDay(latest.end + 1)}, the day after {latest.name} ends
        </button>
      )}

      <VideoList videos={theme.videos} onChange={(videos) => onChange({ videos })} />
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-white/50 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-white/40 mt-1">{hint}</span>}
    </label>
  );
}

function VideoList({
  videos,
  onChange,
}: {
  videos: FeaturedVideo[];
  onChange: (videos: FeaturedVideo[]) => void;
}) {
  const { toast } = useToast();
  const [bulk, setBulk] = useState("");
  const [bulkNote, setBulkNote] = useState<string | null>(null);

  const short = LIMITS.minVideos - videos.length;

  function update(index: number, patch: Partial<FeaturedVideo>) {
    onChange(videos.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }

  function addFound(video: FeaturedVideo) {
    if (videos.some((v) => v.id.trim() === video.id)) {
      toast("Already in this theme", true);
      return;
    }
    onChange([...videos, video]);
    toast(`Added ${video.title}`);
  }

  function addBulk() {
    const result = parseBulkVideos(bulk, videos);
    onChange([...videos, ...result.videos]);
    // Unusable lines stay in the box so they can be fixed and added again.
    setBulk(result.rejected.join("\n"));
    setBulkNote(
      [
        `Added ${result.videos.length}.`,
        result.duplicates > 0 && `Skipped ${result.duplicates} already listed.`,
        result.rejected.length > 0 &&
          `${result.rejected.length} left below: each line needs id|title|artist|year.`,
      ]
        .filter(Boolean)
        .join(" ")
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <h3 className="text-sm font-bold text-white">Videos ({videos.length})</h3>
        {short > 0 && (
          <span className="text-xs text-amber-300">
            {short} more needed (minimum {LIMITS.minVideos})
          </span>
        )}
      </div>

      {videos.length > 0 && (
        <div className="overflow-auto max-h-[28rem] rounded-xl border border-white/10">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-[#12122a] sticky top-0 z-10">
              <tr className="text-left text-xs text-white/50">
                <th className="px-2 py-2 w-8" />
                <th className="px-1 py-2 w-36 font-semibold">Video ID</th>
                <th className="px-1 py-2 font-semibold">Title</th>
                <th className="px-1 py-2 font-semibold">Artist</th>
                <th className="px-1 py-2 w-20 font-semibold">Song year</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {videos.map((v, i) => (
                <tr key={i}>
                  <td className="px-2 text-xs text-white/30 text-right">{i + 1}</td>
                  <td className="p-1">
                    <input
                      className="admin-input font-mono"
                      aria-label={`Video ${i + 1} ID`}
                      value={v.id}
                      onChange={(e) => update(i, { id: e.target.value })}
                    />
                  </td>
                  <td className="p-1">
                    <input
                      className="admin-input"
                      aria-label={`Video ${i + 1} title`}
                      value={v.title}
                      onChange={(e) => update(i, { title: e.target.value })}
                    />
                  </td>
                  <td className="p-1">
                    <input
                      className="admin-input"
                      aria-label={`Video ${i + 1} artist`}
                      value={v.artist}
                      onChange={(e) => update(i, { artist: e.target.value })}
                    />
                  </td>
                  <td className="p-1">
                    <input
                      className="admin-input"
                      inputMode="numeric"
                      maxLength={4}
                      aria-label={`Video ${i + 1} year`}
                      value={v.year ?? ""}
                      onChange={(e) => update(i, { year: parseYear(e.target.value) })}
                    />
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => onChange(videos.filter((_, j) => j !== i))}
                      aria-label={`Remove video ${i + 1}`}
                      className="p-2 text-white/40 hover:text-red-300"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button
        onClick={() => onChange([...videos, { id: "", title: "", artist: "", year: null }])}
        disabled={videos.length >= LIMITS.maxVideos}
        className={smallButton}
      >
        + Add one video
      </button>

      <VideoSearch onPick={addFound} />

      <div className="space-y-2">
        <Field label="Paste in bulk, one id|title|artist|year per line">
          <textarea
            className="admin-input font-mono"
            rows={4}
            value={bulk}
            placeholder="281280560|Song title|Artist|1994"
            onChange={(e) => setBulk(e.target.value)}
          />
        </Field>
        <div className="flex items-center gap-3">
          <button onClick={addBulk} disabled={!bulk.trim()} className={smallButton}>
            Add pasted videos
          </button>
          {bulkNote && <span className="text-xs text-white/50">{bulkNote}</span>}
        </div>
      </div>
    </div>
  );
}

function VideoSearch({ onPick }: { onPick: (video: FeaturedVideo) => void }) {
  const { user } = useAdminAuth();
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<FeaturedVideo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !term.trim()) return;
    setSearching(true);
    setError(null);
    setResults(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/admin/music-videos?${new URLSearchParams({ term })}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Search failed (${res.status})`);
      setResults(data.videos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-2">
      <form onSubmit={search} className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Search Apple Music videos">
            <input
              className="admin-input"
              value={term}
              placeholder="Song and artist"
              onChange={(e) => setTerm(e.target.value)}
            />
          </Field>
        </div>
        <button type="submit" disabled={searching || !term.trim()} className={`${smallButton} mb-1`}>
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
      {error && <p className="text-xs text-red-300">{error}</p>}
      {results?.length === 0 && <p className="text-xs text-white/40">No music videos found.</p>}
      {results && results.length > 0 && (
        <>
          <p className="text-xs text-white/40">
            Years are the video&apos;s release. Check them against the original song after adding.
          </p>
          <ul className="rounded-xl border border-white/10 divide-y divide-white/5">
            {results.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="flex-1 min-w-0 truncate text-white/80">
                  {v.title} <span className="text-white/40">· {v.artist} · {v.year ?? "year?"}</span>
                </span>
                <button onClick={() => onPick(v)} className={smallButton}>
                  Add
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
