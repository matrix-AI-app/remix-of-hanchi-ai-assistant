import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Expose-Headers": "X-Lovable-AIG-Run-ID",
};
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
type SearchResult = { title: string; url: string; snippet: string };

async function searchWeb(query: string, limit: number): Promise<SearchResult[]> {
  // DuckDuckGo's HTML search needs no private key or client credentials.
  const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query.slice(0, 220))}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; MatrixAI/1.0)" },
  });
  if (!response.ok) throw new Error("Web search is unavailable right now.");
  const html = await response.text();
  const results: SearchResult[] = [];
  for (const match of html.matchAll(/<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const raw = match[1].replace(/&amp;/g, "&");
    const link = raw.startsWith("//") ? `https:${raw}` : raw;
    const parsed = new URL(link, "https://duckduckgo.com");
    const url = parsed.searchParams.get("uddg") || parsed.href;
    if (!/^https?:\/\//.test(url)) continue;
    const title = match[2].replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    if (title) results.push({ title, url, snippet: "" });
    if (results.length >= limit) break;
  }
  return results;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { messages = [], language = "en", images = [], searchWeb: useSearch = false,
      thinkMode = false, deepResearch = false, customSystemPrompt = "", tone = "default", userMemory = "" } = await req.json();
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "AI is not configured for this workspace." }, 401);
    const safeMessages = Array.isArray(messages) ? messages.slice(-20).filter((m) => m?.role === "user" || m?.role === "assistant") : [];
    const last = [...safeMessages].reverse().find((m) => m.role === "user");
    if (!last?.content) return json({ error: "Enter a message to continue." }, 400);
    let sources: SearchResult[] = [];
    if (useSearch || deepResearch) {
      try { sources = await searchWeb(String(last.content), deepResearch ? 8 : 5); }
      catch (error) { console.error("Search unavailable", error); }
    }
    const searchContext = sources.length
      ? `\nCurrent search results (links are leads, not verified page content; do not invent details):\n${sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.url}`).join("\n")}`
      : (useSearch || deepResearch) ? "\nLive search returned no usable sources. Say clearly that you could not verify current facts." : "";
    const instructions = `${customSystemPrompt || "You are Matrix AI, a clear, thoughtful assistant. Be accurate, direct, and transparent about uncertainty."}
Reply in ${language}. Tone: ${tone}. ${thinkMode || deepResearch ? "Work through complex questions carefully, check assumptions, and give a concise conclusion; do not reveal private reasoning." : ""}
${deepResearch ? "Structure the answer with findings, evidence, limitations, and a conclusion. Cite sources by numbered link when relevant; distinguish search-result titles from verified article content." : ""}
${userMemory ? `User preferences: ${String(userMemory).slice(0, 2000)}` : ""}${searchContext}`;
    const input = safeMessages.map((m) => ({
      role: m.role,
      content: m === last && Array.isArray(images) && images.length
        ? [{ type: "input_text", text: String(m.content) }, ...images.slice(0, 4).map((image: string) => ({ type: "input_image", image_url: image.startsWith("data:") ? image : `data:image/jpeg;base64,${image}` }))]
        : String(m.content || ""),
    }));
    const upstream = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST", signal: req.signal,
      headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
      body: JSON.stringify({ model: "openai/gpt-6-astra", instructions, input, stream: true, store: false,
        reasoning: { effort: deepResearch || thinkMode ? "medium" : "low", summary: "auto" }, include: ["reasoning.encrypted_content"] }),
    });
    if (!upstream.ok) {
      const error = await upstream.json().catch(() => ({}));
      return json({ error: error.message || error.error?.message || `AI request failed (${upstream.status}).` }, upstream.status);
    }
    if (!upstream.body) return json({ error: "AI did not return a stream." }, 502);
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const emit = (payload: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        const reader = upstream.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let content = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split("\n\n");
            buffer = frames.pop() || "";
            for (const frame of frames) {
              const data = frame.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\n");
              if (!data || data === "[DONE]") continue;
              let event;
              try { event = JSON.parse(data); } catch { continue; }
              if (event.type === "response.output_text.delta" && event.delta) {
                content += event.delta;
                emit({ choices: [{ delta: { content: event.delta } }] });
              } else if (event.type === "error" || event.type === "response.failed") {
                emit({ error: event.error?.message || event.response?.error?.message || "AI generation failed." });
                return;
              }
            }
          }
          if (!content) emit({ error: "The AI returned no answer. Please try again." });
          else emit({ choices: [{ delta: {} }], metadata: { sources, thought: deepResearch ? `Research complete · ${sources.length} search results reviewed` : undefined } });
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (error) {
          if (!req.signal.aborted) emit({ error: error instanceof Error ? error.message : "Stream interrupted." });
        } finally { reader.releaseLock(); controller.close(); }
      },
    });
    return new Response(stream, { headers: { ...corsHeaders, "Content-Type": "text/event-stream", ...(upstream.headers.get("X-Lovable-AIG-Run-ID") ? { "X-Lovable-AIG-Run-ID": upstream.headers.get("X-Lovable-AIG-Run-ID") || "" } : {}) } });
  } catch (error) {
    if (req.signal.aborted) return new Response(null, { status: 499, headers: corsHeaders });
    return json({ error: error instanceof Error ? error.message : "Unexpected chat error." }, 500);
  }
});
