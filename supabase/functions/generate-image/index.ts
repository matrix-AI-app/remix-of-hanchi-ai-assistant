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
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!prompt) throw new Error("Prompt is required");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    console.log(`Image request - Prompt: "${prompt.substring(0, 80)}", Style: ${style}, Sticker: ${isSticker}`);

    // Build enhanced prompt
    let enhancedPrompt = prompt;
    const styleEnhancements: Record<string, string> = {
      sticker: `${prompt}, WhatsApp sticker format, clean design, solid white background, high contrast, clear edges, modern illustration, sharp details`,
      anime: `${prompt}, anime style, manga art, vibrant colors, studio ghibli quality, masterpiece`,
      realistic: `${prompt}, photorealistic, professional photography, ultra detailed, natural lighting, 8k`,
      cinematic: `${prompt}, cinematic photography, dramatic lighting, anamorphic lens, film grain, blockbuster quality`,
      cartoon: `${prompt}, cartoon style, colorful, fun, pixar style, 3d render, professional animation`,
      pixel_art: `${prompt}, pixel art, 16-bit, retro game style, colorful pixels`,
      cyberpunk: `${prompt}, cyberpunk style, neon lights, futuristic, sci-fi, purple and cyan, high tech`,
      watercolor: `${prompt}, watercolor painting, soft colors, artistic, flowing, delicate`,
      oil_painting: `${prompt}, oil painting, classical art, rich colors, textured brushstrokes, masterpiece`,
      minimalist: `${prompt}, minimalist design, clean lines, simple shapes, elegant simplicity`,
      "3d_render": `${prompt}, 3D render, octane render, unreal engine 5, realistic lighting, 8K`,
      vintage: `${prompt}, vintage style, retro aesthetic, warm tones, film grain, nostalgic`,
      neon: `${prompt}, neon glow, vibrant neon colors, dark background, synthwave, high contrast`,
      professional: `${prompt}, professional photography, clean composition, studio lighting, commercial quality`,
      creative: `${prompt}, creative artistic style, imaginative, vibrant colors, award-winning`,
      nigerian: `${prompt}, Nigerian style, vibrant Ankara patterns, African aesthetic, colorful, detailed`,
      portrait: `${prompt}, professional portrait, studio lighting, shallow depth of field, magazine quality`,
    };

    if (isSticker) {
      enhancedPrompt = styleEnhancements.sticker;
    } else {
      enhancedPrompt = styleEnhancements[style] || `${prompt}, high quality, detailed, professional, 4K`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: enhancedPrompt }],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error(`Image generation failed: ${response.status}`);
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) throw new Error("No image generated");

    return new Response(
      JSON.stringify({
        success: true,
        image_url: imageUrl,
        message: "Image generated! 🎨",
        prompt: enhancedPrompt,
        style,
        isSticker,
        provider: "lovable",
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
