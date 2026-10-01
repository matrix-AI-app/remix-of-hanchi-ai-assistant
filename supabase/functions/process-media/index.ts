import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, data, mimeType, fileName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    let result: any = {};

    if (type === 'transcribe') {
      // Audio transcription (supports opus, ogg, mp3, wav, m4a, webm, etc.)
      const binaryAudio = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      const formData = new FormData();
      const ext = fileName?.split('.').pop() || 'webm';
      const audioBlob = new Blob([binaryAudio], { type: mimeType || 'audio/webm' });
      formData.append('file', audioBlob, `audio.${ext}`);
      formData.append('model', 'whisper-1');

      const response = await fetch('https://ai.gateway.lovable.dev/v1/audio/transcriptions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}` },
        body: formData,
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Transcription error:', response.status, errText);
        if (response.status === 429) throw new Error('Rate limit exceeded. Please try again shortly.');
        if (response.status === 402) throw new Error('Credits exhausted.');
        throw new Error('Transcription failed');
      }

      const transcription = await response.json();
      result = { text: transcription.text, type: 'transcription' };

    } else if (type === 'ocr' || type === 'image-analyze') {
      // Image OCR / analysis using vision model
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content: type === 'ocr'
                ? 'You are an OCR assistant. Extract ALL text from the image exactly as it appears. Preserve formatting, line breaks, and structure. Return only the extracted text, nothing else.'
                : 'You are an image analysis assistant. Describe the image in detail, including objects, text, colors, composition, and any notable elements.'
            },
            {
              role: 'user',
              content: [
                { type: 'text', text: type === 'ocr' ? 'Extract all text from this image:' : 'Analyze this image in detail:' },
                { type: 'image_url', image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${data}` } }
              ]
            }
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error('Vision error:', response.status, errText);
        if (response.status === 429) throw new Error('Rate limit exceeded.');
        if (response.status === 402) throw new Error('Credits exhausted.');
        throw new Error('Image processing failed');
      }

      const visionResult = await response.json();
      const content = visionResult.choices?.[0]?.message?.content || '';
      result = { text: content, type: type === 'ocr' ? 'ocr' : 'analysis' };

    } else if (type === 'document-extract') {
      const binaryDocument = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      const documentBlob = new Blob([binaryDocument], { type: mimeType || 'application/octet-stream' });
      const formData = new FormData();
      const ext = fileName?.split('.').pop() || 'pdf';
      formData.append('file', documentBlob, `document.${ext}`);
      formData.append('purpose', 'user_data');
      formData.append('model', 'google/gemini-2.5-flash');

      const response = await fetch('https://ai.gateway.lovable.dev/v1/files', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${LOVABLE_API_KEY}` },
        body: formData,
      });
      if (!response.ok) throw new Error('Document reading failed');
      const uploaded = await response.json();
      result = { text: uploaded.text || uploaded.content || '', type: 'document' };

    } else if (type === 'video-analyze') {
      // Video: extract first frame description via vision
      // For video, we accept a base64 frame or the full video
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content: 'You are a video analysis assistant. Describe what you see in this video frame. If there is text, extract it. Identify objects, people, actions, and context.'
            },
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Analyze this video frame:' },
                { type: 'image_url', image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${data}` } }
              ]
            }
          ],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) throw new Error('Rate limit exceeded.');
        if (response.status === 402) throw new Error('Credits exhausted.');
        throw new Error('Video processing failed');
      }

      const videoResult = await response.json();
      result = { text: videoResult.choices?.[0]?.message?.content || '', type: 'video-analysis' };

    } else if (type === 'summarize') {
      // Conversation summarization
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-lite',
          messages: [
            { role: 'system', content: 'Summarize the following conversation concisely. Highlight key topics, decisions, and action items. Use bullet points.' },
            { role: 'user', content: data }
          ],
        }),
      });

      if (!response.ok) throw new Error('Summarization failed');
      const sumResult = await response.json();
      result = { text: sumResult.choices?.[0]?.message?.content || '', type: 'summary' };

    } else if (type === 'auto-tag') {
      // Auto-tag a conversation
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-lite',
          messages: [
            { role: 'system', content: 'Analyze this conversation and return 3-5 relevant tags/categories. Return ONLY a JSON array of strings, e.g. ["coding", "python", "web development"]. No other text.' },
            { role: 'user', content: data }
          ],
        }),
      });

      if (!response.ok) throw new Error('Auto-tagging failed');
      const tagResult = await response.json();
      const tagText = tagResult.choices?.[0]?.message?.content || '[]';
      try {
        const tags = JSON.parse(tagText);
        result = { tags, type: 'tags' };
      } catch {
        result = { tags: [], type: 'tags' };
      }

    } else if (type === 'smart-search') {
      // Smart search across messages
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash-lite',
          messages: [
            { role: 'system', content: `You are a search assistant. The user wants to find specific information in their conversation history. Given the search query and conversation data, return the most relevant messages/snippets. Format as a JSON array of objects with "content" and "relevance" (0-1) fields.` },
            { role: 'user', content: `Search query: "${data.query}"\n\nConversation data:\n${data.messages}` }
          ],
        }),
      });

      if (!response.ok) throw new Error('Smart search failed');
      const searchResult = await response.json();
      result = { text: searchResult.choices?.[0]?.message?.content || '', type: 'search-results' };
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Process media error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Processing failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
