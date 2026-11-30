import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { byCategory, dayKey, round2, streakDays } from "@/lib/carbon-engine";
import {
  detectLang,
  localReply,
  systemPrompt,
  type ChatContext,
  type ChatMessage,
} from "@/lib/chat-assistant";

/**
 * Chat API — server-side proxy.
 *
 * If OPENAI_API_KEY or ANTHROPIC_API_KEY exists on the server, the
 * conversation is forwarded to that provider with a grounded system prompt
 * (keys are read from process.env and never exposed to the browser).
 * Otherwise the built-in local assistant answers from the app's own
 * factors and the signed-in user's real data. No key configured → no
 * external call is ever attempted, and we never pretend an LLM replied.
 */
export async function POST(req: NextRequest) {
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > 16_000) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const body = payload as { messages?: unknown; lang?: unknown };

  const raw = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  const messages: ChatMessage[] = raw
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));

  if (!messages.some((m) => m.role === "user")) {
    return NextResponse.json({ error: "messages required" }, { status: 400 });
  }

  // language: client preference > detected from Devanagari > English
  const lastUser = [...messages].reverse().find((m) => m.role === "user")!.content;
  const lang: "en" | "hi" =
    detectLang(lastUser) === "hi" || body.lang === "hi" ? "hi" : "en";

  // signed-in user's real data (optional — guests get general answers)
  const user = await currentUser();
  let stats: ChatContext["stats"] = null;
  let acts: ChatContext["activities"] = [];

  if (user) {
    const rows = await db
      .select({
        date: activities.date,
        category: activities.category,
        activityType: activities.activityType,
        quantity: activities.quantity,
        emissionsKg: activities.emissionsKg,
      })
      .from(activities)
      .where(eq(activities.userId, user.id));

    acts = rows;
    const monthStart = dayKey(
      new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    );
    const monthRows = rows.filter((r) => r.date >= monthStart);
    const today = dayKey(new Date());
    stats = {
      monthTotal: round2(monthRows.reduce((s, r) => s + r.emissionsKg, 0)),
      todayTotal: round2(rows.filter((r) => r.date === today).reduce((s, r) => s + r.emissionsKg, 0)),
      byCategory: byCategory(monthRows),
      streak: streakDays(rows),
      monthlyTarget: user.monthlyReductionGoalKg,
    };
  }

  const ctx: ChatContext = {
    lang,
    stats,
    activities: acts,
    signedIn: !!user,
  };

  // ---- optional LLM provider (keys stay server-side) ----
  const openaiKey = process.env.OPENAI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  try {
    if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          max_tokens: 550,
          messages: [
            { role: "system", content: systemPrompt(ctx) },
            ...messages.slice(-8),
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data?.choices?.[0]?.message?.content?.trim();
        if (reply) return NextResponse.json({ reply, provider: "openai" });
      }
      console.warn(`OpenAI chat provider returned HTTP ${res.status}`);
    } else if (anthropicKey) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": anthropicKey,
          "anthropic-version": "2023-06-01",
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || "claude-3-5-haiku-latest",
          max_tokens: 550,
          system: systemPrompt(ctx),
          messages: messages.slice(-8),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data?.content?.[0]?.text?.trim();
        if (reply) return NextResponse.json({ reply, provider: "anthropic" });
      }
      console.warn(`Anthropic chat provider returned HTTP ${res.status}`);
    }
  } catch (error) {
    console.warn("Chat provider request failed; returning a local response.", error);
  }

  return NextResponse.json({ reply: localReply(messages, ctx), provider: "local" });
}
