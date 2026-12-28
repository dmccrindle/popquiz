"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdminAuth } from "./AdminAuthGate";
import { useToast } from "./Toast";
import FeaturedThemeEditor from "./FeaturedThemeEditor";
import FeaturedTimeline from "./FeaturedTimeline";
import { formatDateKey } from "@/lib/trivia";
import {
  cleanFeatured,
  dayNumber,
  emptyFeatured,
  FeaturedFile,
  FeaturedIssue,
  FeaturedState,
  FeaturedTheme,
  featuredWarnings,
  formatDay,
  LIMITS,
  parseFeatured,
  serializeFeatured,
  themeRange,
  validateFeatured,
} from "@/lib/featured";

const LIVE_URL = "https://popquizparty.com/featured.json";
const EMPTY_JSON = serializeFeatured(emptyFeatured());

// Unsaved edits are mirrored here so leaving the page doesn't lose a
// half-built theme (which can't be saved until it is valid).
const BACKUP_KEY = "featured-admin-unsaved";

const buttonClass =
  "px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-semibold text-white/70 hover:text-white hover:border-white/30 transition-colors disabled:opacity-40 disabled:pointer-events-none";
const primaryClass =
  "px-5 py-2 rounded-full bg-gradient-to-r from-accent-pink to-accent-purple text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:pointer-events-none";

function parseJson(json: string | null): FeaturedFile {
  return (json && parseFeatured(JSON.parse(json))) || emptyFeatured();
}

function readBackup(savedJson: string): FeaturedFile | null {
  try {
    const backup = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "null");
    return backup?.base === savedJson ? parseFeatured(backup.file) : null;
  } catch {
    return null;
  }
}

function uniqueId(base: string, themes: FeaturedTheme[]): string {
  const taken = new Set(themes.map((t) => t.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}_${n}`;
  return id;
}

export default function FeaturedPanel() {
  const { user } = useAdminAuth();
  const { toast } = useToast();
  const [state, setState] = useState<FeaturedState | null>(null);
  const [file, setFile] = useState<FeaturedFile>(emptyFeatured);
  const [selected, setSelected] = useState<number | null>(null);
  // Changes when a different theme is opened (not when one is reordered), so
  // half-typed paste/search text never carries over to another theme.
  const [editorKey, setEditorKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const today = dayNumber(formatDateKey(new Date())) ?? 0;

  const request = useCallback(
    async (body?: object): Promise<FeaturedState> => {
      if (!user) throw new Error("Not signed in.");
      const token = await user.getIdToken();
      const res = await fetch("/api/admin/featured", {
        method: body ? "POST" : "GET",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      return data as FeaturedState;
    },
    [user]
  );

  const load = useCallback(async () => {
    setError(null);
    try {
      const next = await request();
      const savedJson = next.draftJson ?? EMPTY_JSON;
      const backup = readBackup(savedJson);
      setState(next);
      setFile(backup ?? parseJson(next.draftJson));
      if (backup) toast("Restored your unsaved changes");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    }
  }, [request, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const savedJson = state?.draftJson ?? EMPTY_JSON;
  const json = useMemo(() => serializeFeatured(file), [file]);
  const issues = useMemo(() => validateFeatured(file), [file]);
  const warnings = useMemo(() => featuredWarnings(file, today), [file, today]);
  const savedIds = useMemo(
    () => new Set(parseJson(state?.draftJson ?? null).themes.map((t) => t.id)),
    [state]
  );
  const dirty = state !== null && json !== savedJson;
  const isLive = state?.liveJson === json;

  useEffect(() => {
    if (!state) return;
    try {
      if (dirty) localStorage.setItem(BACKUP_KEY, JSON.stringify({ base: savedJson, file }));
      else localStorage.removeItem(BACKUP_KEY);
    } catch {
      // Storage full or blocked: only the safety net is lost.
    }
  }, [state, dirty, savedJson, file]);

  function select(index: number | null) {
    setSelected(index);
    setEditorKey((k) => k + 1);
  }

  function setThemes(update: (themes: FeaturedTheme[]) => FeaturedTheme[]) {
    setFile((f) => ({ ...f, themes: update(f.themes) }));
  }

  function addTheme() {
    setThemes((themes) => [
      ...themes,
      {
        id: "theme_",
        name: "",
        description: "",
        icon: "",
        color: "#AA44FF",
        starts: "",
        ends: "",
        videos: [],
      },
    ]);
    select(file.themes.length);
  }

  function duplicateTheme(index: number) {
    const source = file.themes[index];
    const copy = {
      ...source,
      id: uniqueId(`${source.id}_copy`, file.themes),
      videos: source.videos.map((v) => ({ ...v })),
    };
    setThemes((themes) => themes.toSpliced(index + 1, 0, copy));
    select(index + 1);
  }

  function deleteTheme(index: number) {
    const name = file.themes[index].name || "this theme";
    if (!confirm(`Delete ${name}? The live file doesn't change until you publish.`)) return;
    setThemes((themes) => themes.toSpliced(index, 1));
    select(null);
  }

  function moveTheme(index: number, delta: number) {
    const target = index + delta;
    setThemes((themes) => themes.toSpliced(index, 1).toSpliced(target, 0, themes[index]));
    setSelected((s) => (s === index ? target : s === target ? index : s));
  }

  async function submit(action: "save" | "publish") {
    if (issues.length > 0) {
      setShowErrors(true);
      toast(`Fix ${issues.length} problem${issues.length === 1 ? "" : "s"} first`, true);
      return;
    }
    setBusy(action);
    try {
      const next = await request({ action, file });
      setState(next);
      setFile(parseJson(next.draftJson));
      setShowErrors(false);
      toast(action === "save" ? "Draft saved" : "Published. Live within a few minutes");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", true);
    } finally {
      setBusy(null);
    }
  }

  async function revert(versionId: string) {
    if (
      !isLive &&
      !confirm("Restore this version? It goes live and replaces your unpublished changes.")
    )
      return;
    setBusy(versionId);
    try {
      const next = await request({ action: "revert", versionId });
      setState(next);
      setFile(parseJson(next.draftJson));
      select(null);
      setShowErrors(false);
      toast("Version restored");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Revert failed", true);
    } finally {
      setBusy(null);
    }
  }

  function discard() {
    if (!confirm("Discard unsaved changes and go back to the last saved draft?")) return;
    setFile(parseJson(state?.draftJson ?? null));
    select(null);
    setShowErrors(false);
  }

  if (!state) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-5xl">
        {error ? (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300 flex items-center justify-between gap-4">
            {error}
            <button onClick={load} className={buttonClass}>
              Retry
            </button>
          </div>
        ) : (
          <p className="text-sm text-white/40">Loading…</p>
        )}
      </div>
    );
  }

  const status = dirty
    ? { label: "Unsaved changes", style: "bg-amber-500/90 text-black" }
    : isLive
      ? { label: "Live", style: "bg-emerald-500/90 text-white" }
      : { label: state.liveJson ? "Draft, not live" : "Nothing published", style: "bg-white/10 text-white/60" };

  const label = (issue: FeaturedIssue) =>
    issue.theme === null
      ? issue.message
      : `${file.themes[issue.theme]?.name || `Theme ${issue.theme + 1}`}: ${issue.message}`;

  const inSeason = file.themes.flatMap((t, i) => {
    const range = themeRange(t);
    return range && range.start <= today && today <= range.end ? [i] : [];
  });
  const backgroundCount = cleanFeatured(file).background.videoIds.length;
  const theme = selected === null ? undefined : file.themes[selected];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${status.style}`}
        >
          {status.label}
        </span>
        <a
          href={LIVE_URL}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-white/40 hover:text-white underline"
        >
          View live file
        </a>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          {dirty && (
            <button onClick={discard} disabled={busy !== null} className={buttonClass}>
              Discard
            </button>
          )}
          <button
            onClick={() => submit("save")}
            disabled={!dirty || busy !== null}
            className={buttonClass}
          >
            {busy === "save" ? "Saving…" : "Save draft"}
          </button>
          <button
            onClick={() => submit("publish")}
            disabled={isLive || busy !== null}
            className={primaryClass}
          >
            {busy === "publish" ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>

      {showErrors && issues.length > 0 && (
        <IssueList title="Fix before saving" tone="error" messages={issues.map(label)} />
      )}
      {warnings.length > 0 && (
        <IssueList title="Worth checking" tone="warning" messages={warnings.map(label)} />
      )}

      <Section
        title={`Themes (${file.themes.length} of ${LIMITS.themes})`}
        action={
          <button
            onClick={addTheme}
            disabled={file.themes.length >= LIMITS.themes}
            className={buttonClass}
          >
            + Add theme
          </button>
        }
      >
        <FeaturedTimeline
          themes={file.themes}
          today={today}
          selected={selected}
          onSelect={select}
        />
        {file.themes.length === 0 ? (
          <p className="text-sm text-white/40 text-center py-8">
            No themes. The app shows its built-in ones.
          </p>
        ) : (
          <ul className="space-y-2">
            {file.themes.map((t, i) => {
              const range = themeRange(t);
              const problems = issues.filter((issue) => issue.theme === i).length;
              return (
                <li
                  key={i}
                  className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-3 ${
                    selected === i
                      ? "border-accent-pink/50 bg-white/[0.05]"
                      : "border-white/10 bg-white/[0.02]"
                  }`}
                >
                  <button
                    onClick={() => select(selected === i ? null : i)}
                    aria-expanded={selected === i}
                    className="flex items-center gap-3 flex-1 min-w-[200px] text-left"
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ background: t.color || "#AA44FF" }}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-white truncate">
                        {t.name || "Untitled theme"}
                      </span>
                      <span className="block text-xs text-white/50">
                        {range
                          ? `${formatDay(range.start)} – ${formatDay(range.end)}`
                          : "Dates not set"}{" "}
                        · {t.videos.length} videos
                      </span>
                    </span>
                  </button>
                  {problems > 0 && (
                    <span className="text-xs text-red-300">
                      {problems} problem{problems === 1 ? "" : "s"}
                    </span>
                  )}
                  {range && (
                    <SeasonBadge
                      active={inSeason.includes(i)}
                      hidden={inSeason.indexOf(i) >= LIMITS.tilesShown}
                      ended={range.end < today}
                    />
                  )}
                  <div className="flex gap-1">
                    <IconButton
                      label="Move up"
                      disabled={i === 0}
                      onClick={() => moveTheme(i, -1)}
                    >
                      ↑
                    </IconButton>
                    <IconButton
                      label="Move down"
                      disabled={i === file.themes.length - 1}
                      onClick={() => moveTheme(i, 1)}
                    >
                      ↓
                    </IconButton>
                    <IconButton
                      label="Duplicate"
                      disabled={file.themes.length >= LIMITS.themes}
                      onClick={() => duplicateTheme(i)}
                    >
                      ⧉
                    </IconButton>
                    <IconButton label="Delete" onClick={() => deleteTheme(i)}>
                      ✕
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {theme && selected !== null && (
        <Section title={`Edit ${theme.name || "theme"}`}>
          <FeaturedThemeEditor
            key={editorKey}
            theme={theme}
            others={file.themes.filter((_, i) => i !== selected)}
            idFollowsName={!savedIds.has(theme.id)}
            onChange={(patch) =>
              setThemes((themes) =>
                themes.map((t, i) => (i === selected ? { ...t, ...patch } : t))
              )
            }
          />
        </Section>
      )}

      <Section title="Background reel (optional)">
        <p className="text-xs text-white/50">
          Plays behind the home screen only when no theme is in season. Leave empty for the
          app&apos;s automatic picks.
        </p>
        <label className="block">
          <span className="block text-xs text-white/50 mb-1">
            Apple Music video IDs, or id|title|artist|year lines. Only the IDs are kept. ({backgroundCount}; needs {LIMITS.minBackground}–
            {LIMITS.maxBackground})
          </span>
          <textarea
            className="admin-input font-mono"
            rows={6}
            value={file.background.videoIds.join("\n")}
            onChange={(e) => {
              const videoIds = e.target.value ? e.target.value.split("\n") : [];
              setFile((f) => ({ ...f, background: { ...f.background, videoIds } }));
            }}
          />
        </label>
        <label className="block max-w-xs">
          <span className="block text-xs text-white/50 mb-1">Opener video ID (always plays first)</span>
          <input
            className="admin-input font-mono"
            value={file.background.openerVideoId}
            onChange={(e) => {
              const openerVideoId = e.target.value;
              setFile((f) => ({ ...f, background: { ...f.background, openerVideoId } }));
            }}
          />
        </label>
      </Section>

      <Section title="Published versions">
        {state.versions.length === 0 ? (
          <p className="text-sm text-white/40">Nothing published yet.</p>
        ) : (
          <ul className="rounded-2xl border border-white/10 divide-y divide-white/5">
            {state.versions.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="text-white/80">
                  {new Date(v.publishedAt).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span className="text-xs text-white/40 flex-1 min-w-[140px]">
                  {v.themeNames.join(", ") || "No themes"} · {v.videoCount} videos
                </span>
                {v.id === state.liveVersionId ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-emerald-500/90 text-white rounded-full">
                    Live
                  </span>
                ) : (
                  <button
                    onClick={() => revert(v.id)}
                    disabled={busy !== null}
                    className={buttonClass}
                  >
                    {busy === v.id ? "Reverting…" : "Revert to this"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <details className="rounded-2xl border border-white/10 bg-white/[0.02]">
        <summary className="px-4 py-3 text-sm font-bold text-white cursor-pointer">
          Preview JSON
        </summary>
        <pre className="px-4 pb-4 text-xs text-white/70 overflow-auto max-h-96">{json}</pre>
      </details>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function IssueList({
  title,
  tone,
  messages,
}: {
  title: string;
  tone: "error" | "warning";
  messages: string[];
}) {
  const shown = messages.slice(0, 12);
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={`rounded-2xl border p-4 text-sm ${
        tone === "error"
          ? "bg-red-500/10 border-red-500/30 text-red-300"
          : "bg-amber-500/10 border-amber-500/30 text-amber-200"
      }`}
    >
      <p className="font-bold mb-1">{title}</p>
      <ul className="list-disc pl-5 space-y-0.5">
        {shown.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
        {messages.length > shown.length && <li>…and {messages.length - shown.length} more</li>}
      </ul>
    </div>
  );
}

function SeasonBadge({
  active,
  hidden,
  ended,
}: {
  active: boolean;
  hidden: boolean;
  ended: boolean;
}) {
  const [text, style] = active
    ? hidden
      ? ["In season, no tile", "bg-amber-500/90 text-black"]
      : ["In season now", "bg-emerald-500/90 text-white"]
    : [ended ? "Ended" : "Upcoming", "bg-white/10 text-white/50"];
  return (
    <span
      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${style}`}
    >
      {text}
    </span>
  );
}

function IconButton({
  label,
  children,
  ...props
}: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className="w-8 h-8 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-20 disabled:pointer-events-none"
    >
      {children}
    </button>
  );
}
