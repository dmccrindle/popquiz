import { getAdminDb } from "./firebase-admin";
import {
  FeaturedFile,
  FeaturedState,
  FeaturedVersion,
  parseFeatured,
  serializeFeatured,
  validateFeatured,
} from "./featured";

// Files are stored as JSON strings, so what gets served is byte-for-byte what
// was validated, and Firestore doesn't index every video.
const COLLECTION = "featured";
const VERSIONS = "featuredVersions";
const VERSIONS_KEPT = 10;

const draftRef = () => getAdminDb().collection(COLLECTION).doc("draft");
const liveRef = () => getAdminDb().collection(COLLECTION).doc("live");
const versionsRef = () => getAdminDb().collection(VERSIONS);

/** The published featured.json, or null if nothing has been published yet. */
export async function fetchLiveJson(): Promise<string | null> {
  const snap = await liveRef().get();
  return snap.exists ? (snap.get("json") as string) : null;
}

export async function fetchFeaturedState(): Promise<FeaturedState> {
  const [draft, live, versions] = await Promise.all([
    draftRef().get(),
    liveRef().get(),
    versionsRef()
      .orderBy("publishedAt", "desc")
      .limit(VERSIONS_KEPT)
      .select("publishedAt", "themeNames", "videoCount")
      .get(),
  ]);
  return {
    draftJson: draft.exists ? (draft.get("json") as string) : null,
    liveJson: live.exists ? (live.get("json") as string) : null,
    liveVersionId: live.exists ? (live.get("versionId") as string) : null,
    versions: versions.docs.map(
      (d) => ({ id: d.id, ...d.data() }) as FeaturedVersion
    ),
  };
}

/** Callers must have validated `file` first. */
export async function saveDraft(file: FeaturedFile): Promise<void> {
  await draftRef().set({
    json: serializeFeatured(file),
    updatedAt: new Date().toISOString(),
  });
}

/** Callers must have validated `file` first. Live file, draft and history change together. */
export async function publishFeatured(file: FeaturedFile): Promise<void> {
  const json = serializeFeatured(file);
  const publishedAt = new Date().toISOString();
  const existing = await versionsRef().orderBy("publishedAt", "desc").select().get();
  const version = versionsRef().doc();

  const batch = getAdminDb().batch();
  batch.set(version, {
    json,
    publishedAt,
    themeNames: file.themes.map((t) => t.name.trim()),
    videoCount: file.themes.reduce((n, t) => n + t.videos.length, 0),
  });
  batch.set(liveRef(), { json, publishedAt, versionId: version.id });
  batch.set(draftRef(), { json, updatedAt: publishedAt });
  existing.docs.slice(VERSIONS_KEPT - 1).forEach((d) => batch.delete(d.ref));
  await batch.commit();
}

/** Makes an earlier version live again and loads it into the draft. False if it's gone. */
export async function revertFeatured(versionId: string): Promise<boolean> {
  const snap = await versionsRef().doc(versionId).get();
  if (!snap.exists) return false;

  const json = snap.get("json") as string;
  const file = parseFeatured(JSON.parse(json));
  if (!file || validateFeatured(file).length > 0) {
    throw new Error("That version no longer passes validation, so it wasn't restored.");
  }

  const now = new Date().toISOString();
  const batch = getAdminDb().batch();
  batch.set(liveRef(), { json, publishedAt: now, versionId });
  batch.set(draftRef(), { json, updatedAt: now });
  await batch.commit();
  return true;
}
