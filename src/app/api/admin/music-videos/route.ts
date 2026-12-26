import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-token";
import type { FeaturedVideo } from "@/lib/featured";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchResponse = {
  results?: {
    "music-videos"?: {
      data?: {
        id: string;
        attributes?: { name?: string; artistName?: string; releaseDate?: string };
      }[];
    };
  };
};

export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = process.env.APPLE_MUSIC_DEVELOPER_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Search is off until APPLE_MUSIC_DEVELOPER_TOKEN is set. You can still add IDs by hand." },
      { status: 503 }
    );
  }

  const term = new URL(request.url).searchParams.get("term")?.trim();
  if (!term) {
    return NextResponse.json({ error: "Enter a song and artist." }, { status: 400 });
  }

  try {
    const query = new URLSearchParams({ types: "music-videos", limit: "10", term });
    const res = await fetch(`https://api.music.apple.com/v1/catalog/us/search?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      const expired = res.status === 401 || res.status === 403;
      return NextResponse.json(
        {
          error: expired
            ? "Apple Music rejected the developer token. It may have expired."
            : `Apple Music search failed (${res.status}).`,
        },
        { status: 502 }
      );
    }
    const data = (await res.json()) as SearchResponse;
    const videos: FeaturedVideo[] = (data.results?.["music-videos"]?.data ?? []).map((v) => ({
      id: v.id,
      title: v.attributes?.name ?? "",
      artist: v.attributes?.artistName ?? "",
      year: Number(v.attributes?.releaseDate?.slice(0, 4)) || null,
    }));
    return NextResponse.json({ videos });
  } catch (e) {
    console.error("Music video search failed:", e);
    return NextResponse.json({ error: "Apple Music search failed." }, { status: 502 });
  }
}
