import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, style = "default", isSticker = false } = await req.json();
    if (!prompt) throw new Error("Prompt is required");

    console.log(`Image request - Prompt: "${prompt.substring(0, 80)}", Style: ${style}, Sticker: ${isSticker}`);

    // Build enhanced prompt
    let enhancedPrompt = prompt;
    const styleEnhancements: Record<string, string> = {
      sticker: `${prompt}, WhatsApp sticker format, clean design, solid white background, high contrast, clear edges, modern illustration`,
      anime: `${prompt}, anime style, manga art, vibrant colors, masterpiece`,
      realistic: `${prompt}, photorealistic, professional photography, ultra detailed, natural lighting`,
      cinematic: `${prompt}, cinematic photography, dramatic lighting, film grain`,
      cartoon: `${prompt}, cartoon style, colorful, fun, pixar style, 3d render`,
      pixel_art: `${prompt}, pixel art, 16-bit, retro game style`,
      cyberpunk: `${prompt}, cyberpunk style, neon lights, futuristic, sci-fi`,
      watercolor: `${prompt}, watercolor painting, soft colors, artistic`,
      oil_painting: `${prompt}, oil painting, classical art, rich colors, textured brushstrokes`,
      minimalist: `${prompt}, minimalist design, clean lines, simple shapes`,
      "3d_render": `${prompt}, 3D render, octane render, realistic lighting`,
      vintage: `${prompt}, vintage style, retro aesthetic, warm tones, nostalgic`,
      neon: `${prompt}, neon glow, vibrant neon colors, dark background, synthwave`,
      professional: `${prompt}, professional photography, clean composition, studio lighting`,
      creative: `${prompt}, creative artistic style, imaginative, vibrant colors`,
      nigerian: `${prompt}, Nigerian style, vibrant Ankara patterns, African aesthetic`,
      portrait: `${prompt}, professional portrait, studio lighting, shallow depth of field`,
    };

    if (isSticker) {
      enhancedPrompt = styleEnhancements.sticker;
    } else {
      enhancedPrompt = styleEnhancements[style] || `${prompt}, high quality, detailed, professional`;
    }

    // Use Pollinations.ai — free, no API key needed
    const width = 1024;
    const height = 1024;
    const encodedPrompt = encodeURIComponent(enhancedPrompt);
    // Pollinations accepts signed 32-bit seeds; timestamps exceed that limit.
    const seed = Math.floor(Math.random() * 2147483647);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=flux&nologo=true&seed=${seed}`;

    console.log("Fetching from Pollinations.ai...");
    let imageResponse: Response | undefined;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      imageResponse = await fetch(pollinationsUrl);
      if (imageResponse.ok || (imageResponse.status !== 429 && imageResponse.status < 500)) break;
      if (attempt < 2) {
        const retryAfter = Number(imageResponse.headers.get("retry-after"));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 5000) : 800 * (2 ** attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    if (!imageResponse?.ok) {
      const failure = await imageResponse?.text() || "";
      let message = `Image service error (${imageResponse.status})`;
      try {
        const parsed = JSON.parse(failure);
        message = parsed.message || parsed.error || message;
      } catch { /* upstream did not return JSON */ }
      return new Response(JSON.stringify({ success: false, error: message }), {
        status: imageResponse.status === 429 ? 429 : 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const imageBlob = await imageResponse.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(imageBlob)));
    const imageUrl = `data:image/jpeg;base64,${base64}`;

    console.log("Image generated successfully via Pollinations.ai");

    return new Response(
      JSON.stringify({
        success: true,
        image_url: imageUrl,
        message: "Image generated! 🎨",
        prompt: enhancedPrompt,
        style,
        isSticker,
        provider: "pollinations",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Image generation error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
