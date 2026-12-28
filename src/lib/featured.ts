// Shared by the admin UI and the API, so the browser and the server apply
// exactly the same rules. The limits mirror what the Apple TV app accepts.

export const LIMITS = {
  themes: 6,
  minVideos: 10,
  maxVideos: 300,
  minBackground: 5,
  maxBackground: 100,
  fileBytes: 1_000_000,
  nameLength: 16,
  gapDays: 14,
  tilesShown: 2,
} as const;

export const ICON_SUGGESTIONS = [
  "gift",
  "heart.fill",
  "moon.stars",
  "sun.max",
  "leaf",
  "snowflake",
  "flag",
  "party.popper",
];

export type FeaturedVideo = {
  id: string;
  title: string;
  artist: string;
  year: number | null;
};

export type FeaturedTheme = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  starts: string;
  ends: string;
  videos: FeaturedVideo[];
};

/** Editor shape: every field is present, blank when unset. */
export type FeaturedFile = {
  themes: FeaturedTheme[];
  background: { videoIds: string[]; openerVideoId: string };
};

/** `theme` is the index of the theme the issue belongs to, or null for the file. */
export type FeaturedIssue = { theme: number | null; message: string };

export type FeaturedVersion = {
  id: string;
  publishedAt: string;
  themeNames: string[];
  videoCount: number;
};

export type FeaturedState = {
  draftJson: string | null;
  liveJson: string | null;
  liveVersionId: string | null;
  versions: FeaturedVersion[];
};

export function emptyFeatured(): FeaturedFile {
  return { themes: [], background: { videoIds: [], openerVideoId: "" } };
}

// --- Dates (plain YYYY-MM-DD strings, compared as whole days) ---

const DAY_MS = 86_400_000;

/** Whole days since the epoch, or null if this is not a real calendar date. */
export function dayNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== date) return null;
  return ms / DAY_MS;
}

export function dayToDate(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export function formatDay(day: number): string {
  return new Date(day * DAY_MS).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function themeRange(theme: FeaturedTheme): { start: number; end: number } | null {
  const start = dayNumber(theme.starts);
  const end = dayNumber(theme.ends);
  return start === null || end === null || start > end ? null : { start, end };
}

// --- Parsing, cleaning, serialising ---

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export function parseYear(value: unknown): number | null {
  const raw = text(value).trim();
  return /^\d+$/.test(raw) ? Number(raw) : null;
}

/** Turns untrusted JSON into the editor shape. Null if it isn't a featured file at all. */
export function parseFeatured(input: unknown): FeaturedFile | null {
  if (!isRecord(input) || !Array.isArray(input.themes)) return null;
  const background = isRecord(input.background) ? input.background : {};
  return {
    themes: input.themes.map((t: unknown) => {
      const theme = isRecord(t) ? t : {};
      const videos: unknown[] = Array.isArray(theme.videos) ? theme.videos : [];
      return {
        id: text(theme.id),
        name: text(theme.name),
        description: text(theme.description),
        icon: text(theme.icon),
        color: text(theme.color),
        starts: text(theme.starts),
        ends: text(theme.ends),
        videos: videos.map((v) => {
          const video = isRecord(v) ? v : {};
          return {
            id: text(video.id),
            title: text(video.title),
            artist: text(video.artist),
            year: parseYear(video.year),
          };
        }),
      };
    }),
    background: {
      videoIds: Array.isArray(background.videoIds) ? background.videoIds.map(text) : [],
      openerVideoId: text(background.openerVideoId),
    },
  };
}

/** IDs from one line: either `id|title|artist|year`, or IDs separated by spaces/commas. */
function idsFromLine(line: string): string[] {
  const ids = line.includes("|") ? [line.split("|")[0].trim()] : line.split(/[\s,]+/);
  return ids.filter(Boolean);
}

/** Trims every field, and reduces the background lines to unique IDs. */
export function cleanFeatured(file: FeaturedFile): FeaturedFile {
  return {
    themes: file.themes.map((t) => ({
      id: t.id.trim(),
      name: t.name.trim(),
      description: t.description.trim(),
      icon: t.icon.trim(),
      color: t.color.trim().toUpperCase(),
      starts: t.starts.trim(),
      ends: t.ends.trim(),
      videos: t.videos.map((v) => ({
        id: v.id.trim(),
        title: v.title.trim(),
        artist: v.artist.trim(),
        year: v.year,
      })),
    })),
    background: {
      videoIds: [...new Set(file.background.videoIds.flatMap(idsFromLine))],
      openerVideoId: file.background.openerVideoId.split("|")[0].trim(),
    },
  };
}

/** The exact contents of featured.json. Blank optional fields are left out. */
export function serializeFeatured(file: FeaturedFile): string {
  const { themes, background } = cleanFeatured(file);
  const { videoIds, openerVideoId } = background;
  const out = {
    version: 1,
    themes: themes.map(({ id, name, description, icon, color, starts, ends, videos }) => ({
      id,
      name,
      ...(description && { description }),
      ...(icon && { icon }),
      ...(color && { color }),
      starts,
      ends,
      videos,
    })),
    ...((videoIds.length > 0 || openerVideoId) && {
      background: {
        ...(videoIds.length > 0 && { videoIds }),
        ...(openerVideoId && { openerVideoId }),
      },
    }),
  };
  return JSON.stringify(out, null, 2) + "\n";
}

// --- Validation ---

/** Problems that block saving and publishing. */
export function validateFeatured(input: FeaturedFile): FeaturedIssue[] {
  const file = cleanFeatured(input);
  const issues: FeaturedIssue[] = [];

  if (file.themes.length > LIMITS.themes) {
    issues.push({
      theme: null,
      message: `At most ${LIMITS.themes} themes are allowed (there are ${file.themes.length}).`,
    });
  }

  const seenIds = new Set<string>();
  file.themes.forEach((t, theme) => {
    const add = (message: string) => issues.push({ theme, message });

    if (!t.id) add("ID is required.");
    else if (!/^theme_[A-Za-z0-9_]+$/.test(t.id))
      add('ID must start with "theme_" and use only letters, digits and underscores.');
    else if (seenIds.has(t.id)) add(`ID "${t.id}" is already used by another theme.`);
    seenIds.add(t.id);

    if (!t.name) add("Name is required.");
    if (t.color && !/^#[0-9A-F]{6}$/.test(t.color)) add("Colour must look like #RRGGBB.");

    const start = dayNumber(t.starts);
    const end = dayNumber(t.ends);
    if (start === null) add("Start date is required (YYYY-MM-DD).");
    if (end === null) add("End date is required (YYYY-MM-DD).");
    if (start !== null && end !== null && start > end)
      add("Start date must be on or before the end date.");

    if (t.videos.length < LIMITS.minVideos)
      add(`Needs at least ${LIMITS.minVideos} videos (has ${t.videos.length}).`);
    if (t.videos.length > LIMITS.maxVideos)
      add(`At most ${LIMITS.maxVideos} videos are allowed (has ${t.videos.length}).`);

    const seenVideos = new Set<string>();
    t.videos.forEach((v, i) => {
      const missing = [
        !v.id && "ID",
        !v.title && "title",
        !v.artist && "artist",
        v.year === null && "year",
      ].filter(Boolean);
      if (missing.length > 0) add(`Video ${i + 1}: missing ${missing.join(", ")}.`);
      if (v.year !== null && (v.year < 1900 || v.year > 2100))
        add(`Video ${i + 1}: ${v.year} doesn't look like a year.`);
      if (v.id && seenVideos.has(v.id)) add(`Video ${i + 1}: ID ${v.id} is listed twice.`);
      seenVideos.add(v.id);
    });
  });

  const { videoIds, openerVideoId } = file.background;
  const notIds = videoIds.filter((id) => !/^\d+$/.test(id));
  if (notIds.length > 0)
    issues.push({
      theme: null,
      message: `Background reel has ${notIds.length} ${
        notIds.length === 1 ? "entry that isn't a video ID" : "entries that aren't video IDs"
      }: ${notIds.slice(0, 5).join(", ")}${notIds.length > 5 ? "…" : ""}`,
    });
  if (openerVideoId && !/^\d+$/.test(openerVideoId))
    issues.push({ theme: null, message: "Opener video ID must be a number." });

  const count = videoIds.length;
  if (count > 0 && count < LIMITS.minBackground)
    issues.push({
      theme: null,
      message: `Background reel needs at least ${LIMITS.minBackground} video IDs, or none (has ${count}).`,
    });
  if (count > LIMITS.maxBackground)
    issues.push({
      theme: null,
      message: `Background reel allows at most ${LIMITS.maxBackground} video IDs (has ${count}).`,
    });

  const bytes = new TextEncoder().encode(serializeFeatured(file)).length;
  if (bytes >= LIMITS.fileBytes)
    issues.push({
      theme: null,
      message: `File must be under 1 MB (it is ${(bytes / 1_000_000).toFixed(2)} MB).`,
    });

  return issues;
}

/** Things worth a look that don't block publishing. `today` is a day number. */
export function featuredWarnings(input: FeaturedFile, today: number): FeaturedIssue[] {
  const file = cleanFeatured(input);
  const warnings: FeaturedIssue[] = [];

  file.themes.forEach((t, theme) => {
    if (t.name.length > LIMITS.nameLength)
      warnings.push({
        theme,
        message: `Name is ${t.name.length} characters; over ${LIMITS.nameLength} may not fit the tile.`,
      });
    const odd = t.videos.filter((v) => v.id && !/^\d+$/.test(v.id)).length;
    if (odd > 0)
      warnings.push({
        theme,
        message: `${odd} video ID${odd === 1 ? " isn't" : "s aren't"} a plain number. Apple Music IDs normally are.`,
      });
  });

  // Kept in file order, because that decides which tiles show.
  const dated = file.themes.flatMap((t) => {
    const range = themeRange(t);
    return range && range.end >= today ? [{ name: t.name || t.id, ...range }] : [];
  });

  // The set of active themes only grows on a start date, so those are enough to check.
  const byStart = [...dated].sort((a, b) => a.start - b.start);
  const seen = new Set<string>();
  for (const { start } of byStart) {
    const active = dated.filter((t) => t.start <= start && t.end >= start);
    const key = active.map((t) => dated.indexOf(t)).join();
    if (active.length < 2 || seen.has(key)) continue;
    seen.add(key);
    const names = active.map((t) => t.name);
    const until = Math.min(...active.map((t) => t.end));
    const when = start === until ? formatDay(start) : `${formatDay(start)} – ${formatDay(until)}`;
    warnings.push({
      theme: null,
      message:
        active.length > LIMITS.tilesShown
          ? `${when}: ${active.length} themes overlap (${names.join(", ")}). Only ${names
              .slice(0, LIMITS.tilesShown)
              .join(" and ")} will have tiles.`
          : `${when}: ${names.join(" and ")} overlap. Both tiles will show.`,
    });
  }

  let coveredTo: number | null = null;
  for (const t of byStart) {
    if (coveredTo !== null) {
      const gap = t.start - coveredTo - 1;
      if (gap > LIMITS.gapDays)
        warnings.push({
          theme: null,
          message: `${gap}-day gap before ${t.name} (${formatDay(coveredTo + 1)} – ${formatDay(
            t.start - 1
          )}). Only built-in themes can show then.`,
        });
    }
    coveredTo = Math.max(coveredTo ?? t.end, t.end);
  }

  return warnings;
}

// --- Bulk paste ---

/** Parses `id|title|artist|year` lines. Lines that can't be used come back in `rejected`. */
export function parseBulkVideos(
  input: string,
  existing: FeaturedVideo[]
): { videos: FeaturedVideo[]; duplicates: number; rejected: string[] } {
  const seen = new Set(existing.map((v) => v.id.trim()));
  const videos: FeaturedVideo[] = [];
  const rejected: string[] = [];
  let duplicates = 0;

  for (const line of input.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split("|").map((p) => p.trim());
    const [id, title, artist, rawYear] = parts;
    const year = parseYear(rawYear);
    if (parts.length !== 4 || !id || !title || !artist || year === null) {
      rejected.push(line);
    } else if (seen.has(id)) {
      duplicates++;
    } else {
      seen.add(id);
      videos.push({ id, title, artist, year });
    }
  }
  return { videos, duplicates, rejected };
}
