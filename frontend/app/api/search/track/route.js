import { NextResponse } from "next/server";
import { API_URL } from "@/utils/api";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body?.query) {
      return NextResponse.json({ success: false, message: "Query is required" }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    try {
      await fetch(`${API_URL}/search/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: body.eventType,
          query: body.query,
          intent: body.intent,
          clickedUrl: body.clickedUrl,
          clickedTitle: body.clickedTitle,
          clickedType: body.clickedType,
          clickedPosition: body.clickedPosition,
          fallbackUsed: body.fallbackUsed,
          fallbackLevel: body.fallbackLevel,
          totalResults: body.totalResults,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ success: true }, { status: 200 });
  }
}
