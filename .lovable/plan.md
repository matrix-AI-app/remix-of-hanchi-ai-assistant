

# Feature Expansion & UX Improvement Plan

## Overview
Add standout features inspired by ChatGPT, Claude, Gemini, Grok, and DeepSeek. Improve prompt library design, create a dedicated Sticker Studio page, enhance image generation UX, and add hidden/power-user features.

## Changes

### 1. Prompt Library Redesign (`src/components/PromptQuickAccess.tsx`)
- Add real icons per category: Instagram, Twitter/X, LinkedIn, TikTok icons for social prompts; Code, GraduationCap, Briefcase for others
- Add "Social Media" category with platform-specific icons
- Add prompt count badges per category
- Add "Recently Used" section at top
- Prefill prompt into input instead of auto-sending (let user edit before sending)
- Add a "Use" button vs auto-send on tap

### 2. Dedicated Sticker Studio Page (`src/pages/StickerStudio.tsx`)
- New page at `/sticker-studio` with full-screen sticker creation
- Sticker pack browser (WhatsApp-style grid)
- Text overlay editor built-in
- Style presets: Emoji, Chibi, Meme, Cartoon, Realistic
- Download as sticker pack (individual PNG downloads)
- History of created stickers from `generated_images` table where style = sticker
- Share button

### 3. Enhanced Image Generation in Chat (`src/pages/Index.tsx`)
- When image is generated inline, show: Edit, Download, Share, Delete, "Make variations", "Change style" actions
- Image lightbox on tap (fullscreen preview)
- Save to gallery automatically (insert into `generated_images` table)

### 4. New Pages

**A. Artifacts/Canvas Page** - Like Claude's artifacts
- Already exists partially as `CanvasMode` component
- Make it accessible from sidebar as "Workspace"

**B. Collections Page (`src/pages/Collections.tsx`)**
- Save favorite messages, prompts, images into named collections
- Requires new `collections` and `collection_items` DB tables

**C. Shared Conversations (`src/pages/SharedChat.tsx`)**
- Public share link viewer using existing `shared_conversations` table

### 5. Hidden/Power Features (accessible via shortcuts or plus menu)
- **Keyboard shortcuts** (`/` to focus input, `Ctrl+K` quick search, `Ctrl+N` new chat)
- **System prompt editor** - in settings, let user set a persistent system prompt
- **Export conversation** as PDF/Markdown (already have `conversationExporter.ts`)
- **Pin conversations** to top of sidebar
- **Conversation folders/tags** in sidebar

### 6. Sidebar Improvements (`src/components/AppSidebar.tsx`)
- Add Sticker Studio to quick links
- Replace "New" quick link with "Sticker Studio" (move What's New to settings)
- Add swipe-to-delete gesture hint
- Add conversation preview (first line of last message)

### 7. Plus Menu Improvements (`src/components/EnhancedPlusMenu.tsx`)
- Add "Prompt Library" as a tool
- Add "Export Chat" action
- Add "Sticker Studio" nav link
- Remove generic "Create Sticker" tool (replaced by dedicated page)

### 8. Input Box Fix (`src/components/FloatingInputV2.tsx`)
- Change `onSelectPrompt` to prefill input instead of auto-sending
- Add `Ctrl+K` shortcut to open prompt library

### 9. Gallery Page Fix (`src/pages/Gallery.tsx`)
- Fix duplicate prompt/date display in lightbox
- Add "Edit" and "Create variation" buttons
- Add filter by style

### 10. Search Across Conversations
- Add search in sidebar that queries `messages` table content, not just conversation titles
- Show matching message snippets in results

## Database Changes
- New `collections` table: id, user_id, name, created_at
- New `collection_items` table: id, collection_id, item_type (message/image/prompt), item_id, created_at
- Add `pinned` boolean column to `conversations` table
- RLS policies for all new tables

## Files to Create
| File | Purpose |
|------|---------|
| `src/pages/StickerStudio.tsx` | Dedicated sticker creation page |
| `src/pages/SharedChat.tsx` | Public shared conversation viewer |

## Files to Modify
| File | Changes |
|------|---------|
| `src/components/PromptQuickAccess.tsx` | Redesign with real icons, prefill mode, recent section |
| `src/pages/Index.tsx` | Auto-save generated images, improved inline image actions |
| `src/components/AppSidebar.tsx` | Add Sticker Studio link, conversation preview |
| `src/components/EnhancedPlusMenu.tsx` | Add Prompt Library, Export, Sticker Studio |
| `src/components/FloatingInputV2.tsx` | Prefill mode for prompts, keyboard shortcuts |
| `src/pages/Gallery.tsx` | Fix duplicate display, add edit/variation buttons |
| `src/App.tsx` | Add new routes |
| `src/pages/WhatsNew.tsx` | Add new feature entries |

## Implementation Order
1. Database migrations (collections, pinned column)
2. Prompt Library redesign
3. Sticker Studio page
4. Image generation improvements (auto-save, inline actions)
5. Plus menu + sidebar updates
6. Gallery fixes
7. New routes + What's New updates

