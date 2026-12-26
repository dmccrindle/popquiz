import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-token";
import { parseFeatured, validateFeatured } from "@/lib/featured";
import {
  fetchFeaturedState,
  publishFeatured,
  revertFeatured,
  saveDraft,
} from "@/lib/featured-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function failure(e: unknown, fallback: string) {
  console.error("Featured admin failed:", e);
  return NextResponse.json(
    { error: e instanceof Error ? e.message : fallback },
    { status: 500 }
  );
}

export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  try {
    return NextResponse.json(await fetchFeaturedState());
  } catch (e) {
    return failure(e, "Fetch failed");
  }
}

export async function POST(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const action = body?.action;

  try {
    if (action === "revert") {
      if (typeof body.versionId !== "string" || !/^[A-Za-z0-9]+$/.test(body.versionId)) {
        return NextResponse.json({ error: "Missing version." }, { status: 400 });
      }
      if (!(await revertFeatured(body.versionId))) {
        return NextResponse.json({ error: "That version no longer exists." }, { status: 404 });
      }
    } else if (action === "save" || action === "publish") {
      const file = parseFeatured(body.file);
      if (!file) {
        return NextResponse.json({ error: "Not a valid featured file." }, { status: 400 });
      }
      const issues = validateFeatured(file);
      if (issues.length > 0) {
        return NextResponse.json(
          { error: `Not ${action === "save" ? "saved" : "published"}: ${issues[0].message}`, issues },
          { status: 422 }
        );
      }
      await (action === "save" ? saveDraft(file) : publishFeatured(file));
    } else {
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }
    return NextResponse.json(await fetchFeaturedState());
  } catch (e) {
    return failure(e, "Update failed");
  }
}
