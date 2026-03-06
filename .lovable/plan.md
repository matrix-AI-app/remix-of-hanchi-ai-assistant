

# Comprehensive App Improvement Plan

## Problems Identified

1. **Image generation is slow** -- The edge function tries Replicate first (polling up to 60s), then falls back to Lovable AI. Should use Lovable AI directly as primary since it's faster and doesn't need polling.
2. **New chat flow bug** -- Race condition: `useChat` uses `conversationId` from closure but state hasn't propagated when `sendMessage` fires. The `sendMessage` callback captures stale `conversationId`.
3. **Can't view previous conversations** -- Sidebar conversations load but clicking them may not properly load messages due to state timing.
4. **Input box positioning** -- Input sits at absolute bottom with gradient, needs refinement.
5. **Missing pages and features** -- No dedicated image gallery, no prompt quick-access from chat, limited feature set.
6. **Design needs more sophistication** -- Current design is functional but basic.

## Plan

### 1. Fix Image Generation Speed (Edge Function)
- Rewrite `generate-image/index.ts` to use Lovable AI (`google/gemini-2.5-flash-image`) as the **primary** method, skipping Replicate entirely
- Remove the polling mechanism -- Lovable AI returns immediately
- Keep the style/prompt enhancement logic but simplify the function significantly
- This alone should reduce image generation from 30-60s to 3-5s

### 2. Fix New Chat Creation Race Condition
- In `useChat.ts`, the `sendMessage` callback captures `conversationId` from its closure. When `Index.tsx` creates a conversation and sets state, the callback still sees `null`
- Fix: Pass `conversationId` directly to `sendMessage` as an optional parameter instead of relying on React state
- Update `sendMessage` signature: `sendMessage(content, images?, overrideConversationId?)`
- In `Index.tsx`, pass the newly created `convId` directly to `sendMessage`

### 3. Fix Previous Conversation Loading
- The sidebar `onSelectConversation` sets `currentConversationId`, which triggers `useChat`'s `useEffect` to load messages -- this should work
- Verify and ensure the `loadMessages` function properly clears old messages before loading new ones
- Add loading state indicator when switching conversations

### 4. Add Prompt Quick-Access in Chat Input
- Add a new component `PromptQuickAccess` that shows a searchable list of prompt templates
- Trigger it from the plus menu or a dedicated button in the input
- When a prompt is selected, prefill it in the chat input for editing before sending

### 5. Add New Pages
- **Image Gallery** (`/gallery`) -- View all generated images across conversations with download/delete
- **Changelog/What's New** (`/whats-new`) -- Show app updates and new features
- Add routes to `App.tsx`

### 6. Design Refinements
- **Chat page**: Improve empty state with more visual hierarchy, add subtle animations to suggestion chips
- **Input box**: Adjust positioning -- use `sticky bottom-0` instead of `absolute`, ensure proper spacing
- **Message bubbles**: Add subtle entry animations, improve image display with lightbox
- **Sidebar**: Add conversation preview snippets, smoother transitions
- **All pages**: Consistent Material 3 elevation system, better card designs with subtle shadows

### 7. Production-Ready Features
- Add **haptic feedback** patterns for mobile (via CSS `active:` states already present)
- Add **pull-to-refresh** on conversation list
- Add **swipe-to-delete** on conversation items in sidebar
- Add **image editing** inline -- when image is generated, show "Edit" button that sends the image back with a new prompt
- Add **conversation search** across all messages (not just titles)

## Files to Create/Modify

| File | Action |
|------|--------|
| `supabase/functions/generate-image/index.ts` | Rewrite to use Lovable AI as primary |
| `src/hooks/useChat.ts` | Fix race condition, accept conversationId param |
| `src/pages/Index.tsx` | Pass convId to sendMessage, improve empty state, fix input position |
| `src/components/FloatingInputV2.tsx` | Add prompt quick-access trigger |
| `src/components/PromptQuickAccess.tsx` | New -- searchable prompt picker sheet |
| `src/pages/Gallery.tsx` | New -- image gallery page |
| `src/pages/WhatsNew.tsx` | New -- changelog/updates page |
| `src/App.tsx` | Add new routes |
| `src/components/AppSidebar.tsx` | Add Gallery + What's New nav links |
| `src/components/EnhancedPlusMenu.tsx` | Add prompt library shortcut |
| `src/components/MessageBubbleV2.tsx` | Add image edit button for generated images |

## Implementation Order
1. Fix critical bugs (chat race condition, conversation loading)
2. Fix image generation speed (edge function rewrite)
3. Add prompt quick-access
4. Add new pages (Gallery, What's New)
5. Design refinements across all components

