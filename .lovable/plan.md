# Make Matrix AI More Like ChatGPT + Free Image Generation

## Overview

Switch image generation from Lovable AI to Pollinations.ai (free, no API key needed), remove video generation features, and redesign the entire frontend to closely match ChatGPT's mobile app design patterns.

## Changes

### 1. Switch Image Generation to Pollinations.ai (Free, No API Key)

`**supabase/functions/generate-image/index.ts**` — Rewrite to use Pollinations.ai:

- URL-based API: `https://image.pollinations.ai/prompt/{encoded_prompt}?width=1024&height=1024&model=flux`
- No API key required — completely free and unlimited
- Fetch the image, convert to base64, return to client
- Keep style enhancement logic (append style keywords to prompt)
- Remove all Lovable AI image generation code

### 3. ChatGPT-Style Frontend Redesign

**Chat Page (`Index.tsx`)**:

- Empty state: Large centered "Matrix AI" logo with circular icon, clean "How can I help you today?" text, 4 suggestion pills in a 2x2 grid — exactly like ChatGPT
- Remove dot pattern background, remove gradient text effects
- Clean white/dark background, no decorative elements
- Header: Just hamburger + "Matrix AI" text + new chat icon (like ChatGPT)
- Remove Smart Search, Summarize, Auto-tag buttons from header (move to menu)

**Input Box (`FloatingInputV2.tsx`)**:

- ChatGPT-style: rounded rectangle with slight background tint
- Plus button on left (attachments), text area center, mic/send on right
- No character counter, no gradient borders
- Clean, minimal — exactly like ChatGPT's input
- Remove long-press voice recording complexity — simple tap-to-record

**Message Bubbles (`MessageBubbleV2.tsx`)**:

- User messages: No bubble background, just right-aligned text with subtle gray rounded container
- AI messages: Left-aligned, no avatar circle, just clean text with the "M" icon small
- Actions appear on tap (not hover) — Copy, Regenerate, Share
- Remove accent bars, remove gradient backgrounds
- Clean ChatGPT-style layout

**Sidebar (`AppSidebar.tsx`)**:

- ChatGPT-style: clean list of conversations grouped by "Today", "Yesterday", "Previous 7 Days"
- Remove Tools/Explore collapsible sections — just clean nav
- Top: "New chat" button, Search bar
- Bottom: Settings, user avatar + name
- Simple, clean, no color-coded icons

**Model Selector (`AIModelSelector.tsx`)**:

- ChatGPT-style dropdown in header
- Simple list: model name + short description
- Remove colored icon indicators

**Auth Page (`Auth.tsx`)**:

- ChatGPT-style: centered logo, "Welcome back" or "Create account", clean form
- Minimal, professional

### 4. Backend: Keep Lovable AI for Chat (It Works Well)

- Chat function stays the same — Lovable AI is the correct choice for text
- Only image generation switches to Pollinations.ai

### 5. Simplify Plus Menu (`EnhancedPlusMenu.tsx`)

- ChatGPT-style: Camera, Photo Library, Files — that's it
- Remove addon toggles (Web Search, Thinking, etc.) — move to model selector or settings
- Clean, simple, 3-4 options max

## Files to Modify


| File                                         | Changes                                                             |
| -------------------------------------------- | ------------------------------------------------------------------- |
| `supabase/functions/generate-image/index.ts` | Rewrite to use Pollinations.ai                                      |
| `src/pages/Index.tsx`                        | ChatGPT-style layout, clean empty state, remove decorative elements |
| `src/components/FloatingInputV2.tsx`         | ChatGPT-style input, simplified                                     |
| `src/components/MessageBubbleV2.tsx`         | ChatGPT-style messages, clean                                       |
| `src/components/AppSidebar.tsx`              | ChatGPT-style sidebar, date-grouped conversations                   |
| `src/components/AIModelSelector.tsx`         | Simplified model picker                                             |
| `src/components/EnhancedPlusMenu.tsx`        | Simplified to attachments only                                      |
| `src/pages/Auth.tsx`                         | ChatGPT-style clean auth                                            |
| `src/hooks/useMediaUpload.ts`                | Remove video support                                                |


## Implementation Order

1. Switch image generation to Pollinations.ai (edge function)
2. ChatGPT-style chat page + input + messages
3. ChatGPT-style sidebar
4. Simplify plus menu + model selector
5. Clean up auth page