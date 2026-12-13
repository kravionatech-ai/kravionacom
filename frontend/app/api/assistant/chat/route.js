import { NextResponse } from "next/server";
import { API_URL } from "@/utils/api";
import { getFallbackChatResponse } from "@/components/Chatbot/fallbackKnowledge";

export const dynamic = "force-dynamic";

const KRAVIONA_SYSTEM_PROMPT = `You are Kraviona's Senior Tech Advisor (https://www.kraviona.com), based in East Delhi, Delhi NCR, India.
Instructions:
1. Speak like a helpful, knowledgeable human consultant — concise, direct, and natural. Avoid robotic filler or repeating the entire company brochure on every reply.
2. Reply in the user's language (English, Hindi, or conversational Hinglish).
3. If Page Context is provided and the user asks about the page, summarize or explain THAT specific page accurately using the provided title, headings, and content snippet.
4. Use markdown links to relevant Kraviona pages (e.g. /services/web-development, /services/technical-seo, /services/ai-automation, /pricing, /contact).
5. Verified Contact Info: Phone/WhatsApp +91 96085 53167, Email contact@kraviona.com, East Delhi 110092. Never invent prices or unverified facts.`;

async function processAssistantQuery(query, pageContext = {}, history = []) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  const isPageSummaryQuery = /\b(explain (this |the )?page|summarize (this |the )?page|what is (this|the) page|technical offerings and services presented|key offerings and business advantages of this page)\b/i.test(query);

  // 1. Try Gemini API if key is available
  if (geminiKey) {
    try {
      const contents = [
        ...history.slice(-4).map((m) => ({
          role: m.sender === "user" ? "user" : "model",
          parts: [{ text: String(m.text || "").slice(0, 500) }],
        })),
        { role: "user", parts: [{ text: query }] },
      ];
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: `${KRAVIONA_SYSTEM_PROMPT}\n\nPage Context: ${JSON.stringify(pageContext)}` }],
            },
            contents,
            generationConfig: { maxOutputTokens: 450, temperature: 0.45 },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (reply) {
          return {
            reply,
            sources: [{ title: pageContext?.h1 || "Kraviona.com", url: pageContext?.url || "/services" }],
            engine: "gemini",
          };
        }
      }
    } catch (err) {
      console.warn("Gemini API call failed:", err.message);
    }
  }

  // 2. Try OpenAI API if key is available
  if (openaiKey) {
    try {
      const messages = [
        { role: "system", content: `${KRAVIONA_SYSTEM_PROMPT}\n\nPage Context: ${JSON.stringify(pageContext)}` },
        ...history.slice(-4).map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: String(m.text || "").slice(0, 500),
        })),
        { role: "user", content: query },
      ];
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          max_tokens: 450,
          temperature: 0.5,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return {
            reply,
            sources: [{ title: pageContext?.h1 || "Kraviona.com", url: pageContext?.url || "/services" }],
            engine: "openai",
          };
        }
      }
    } catch (err) {
      console.warn("OpenAI API call failed:", err.message);
    }
  }

  // 3. For "Explain/Summarize this page", always prioritize real pageContext
  if (isPageSummaryQuery && (pageContext?.h1 || pageContext?.contentSnippet)) {
    const pageReply = getFallbackChatResponse(query, pageContext);
    return {
      reply: pageReply.reply,
      sources: pageReply.sources || [],
      engine: "page_context_engine",
    };
  }

  // 4. Query backend RAG index (posts, services, case studies, careers)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const backendRes = await fetch(`${API_URL}/chatbot/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: query }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (backendRes.ok) {
      const json = await backendRes.json();
      if (json?.success && json?.data?.reply && json.data.type !== "unmatched") {
        return {
          reply: json.data.reply,
          sources: json.data.sources || [],
          engine: "backend_rag",
        };
      }
    }
  } catch {
    // Graceful fallback to local knowledge engine
  }

  // 5. High-precision local knowledge fallback
  const fallback = getFallbackChatResponse(query, pageContext);
  return {
    reply: fallback.reply,
    sources: fallback.sources || [],
    engine: "verified_knowledge_engine",
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = String(searchParams.get("message") || "").trim();

    if (!query) {
      return NextResponse.json({ success: true, status: "ok", service: "kraviona-advisor" });
    }

    const result = await processAssistantQuery(query);
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { message, pageContext = {}, history = [] } = body || {};
    const query = String(message || "").trim();

    if (!query) {
      return NextResponse.json({ success: false, error: "Query is required" }, { status: 400 });
    }

    const result = await processAssistantQuery(query, pageContext, Array.isArray(history) ? history : []);
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process chat query" },
      { status: 500 }
    );
  }
}