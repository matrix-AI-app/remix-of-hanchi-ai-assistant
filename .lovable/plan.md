

# Matrix AI Frontend Redesign - ChatGPT-Inspired Clean Interface

## Overview
Completely redesign the Matrix AI frontend to follow a clean, minimal, professional chat interface pattern similar to modern AI assistants. The current dark/red futuristic glassmorphism theme will be replaced with a clean, light-by-default design with a collapsible sidebar, centered chat input, and streamlined user flow.

## Key Design Changes

### Visual Identity Shift
- **FROM**: Dark background, red accents, glassmorphism, heavy shadows, animated spheres
- **TO**: Clean white/light gray background (with dark mode support), subtle borders, minimal shadows, professional typography
- Keep "Matrix AI" branding but with a cleaner aesthetic
- Color palette: neutral grays, black text, subtle accent color (can keep a refined red or shift to a neutral brand color)

### Architecture (No backend changes needed - frontend only)

## Detailed Plan

### 1. Overhaul Design System (`src/index.css`)
- Replace the dark-only red theme with a clean light theme as default, dark mode as option
- New CSS variables: white backgrounds, gray borders, clean shadows
- Remove glassmorphism effects (glass, glass-strong), heavy red glow shadows
- Replace `.btn-premium`, `.card-premium`, `.card-feature` with clean, flat component styles
- Clean message bubbles: user messages get a subtle colored background (rounded pill), AI messages have no background (just text)
- Minimal scrollbar styling
- Keep all animation utilities but tone them down
- Keep mobile touch optimizations

### 2. Redesign Sidebar (`src/components/AppSidebar.tsx`)
- Clean white/dark sidebar with simple list items
- Thin sidebar (260px) with clean typography
- "New Chat" button at top with a simple icon + text
- Conversation list: simple text items with hover highlight, no complex cards
- Remove quick-link grid (Prompts, Projects, Apps, GPTs) -- move to a dropdown or settings
- User profile at bottom: simple avatar + name
- Sidebar toggle: hamburger icon in header, sidebar overlays on mobile
- Smooth slide-in animation

### 3. Redesign Main Chat Page (`src/pages/Index.tsx`)
**Empty State (new conversation):**
- Centered "Matrix AI" text heading (large, clean)
- Below: the input box (centered in page, not bottom-fixed)
- Below input: small action pills (Attach, Search, Study, Create Image) as subtle bordered chips
- No sphere animation, no quick action cards grid
- Minimal, spacious layout

**Active Chat State:**
- Clean header: model selector dropdown (left), "New Chat" icon button (right)
- Messages area: full-width, max-width container, clean spacing
- AI messages: no bubble background, just text with avatar icon inline
- User messages: subtle rounded background (light gray or brand color)
- Message actions (copy, regenerate, etc.) appear on hover, minimal icons
- Input moves to bottom-fixed position once chat starts
- Stop generation button inline with loading indicator

### 4. Redesign Input Component (`src/components/FloatingInputV2.tsx`)
- Clean rounded rectangle input with subtle border
- Attach button (paperclip icon) on left inside input
- Action chips (Search, Study, Create Image) as small pills below or inside input area
- Send button: circular, appears only when there's content (right side)
- Voice button: separate pill on right
- Remove the heavy container styling, shadows, and glow effects
- Textarea auto-grows smoothly

### 5. Redesign Message Bubbles (`src/components/MessageBubbleV2.tsx`)
- AI messages: small icon/avatar on left, text flows naturally (no bubble background)
- User messages: right-aligned with subtle background pill
- Action buttons (copy, like, dislike, regenerate) in a row below AI messages, visible on hover
- Clean typography, proper spacing
- Thinking process: clean collapsible section
- Sources: simple inline links

### 6. Redesign Auth Page (`src/pages/Auth.tsx`)
- Centered card with clean white background
- Simple logo + "Matrix AI" text at top
- Clean form inputs with labels
- Minimal, no background glows or feature pills

### 7. Update Loading/Thinking States
- `ThinkingIndicatorV2.tsx`: Simple animated dots, clean text "Matrix is thinking..."
- `NoseSphere.tsx`: Replace with simple Matrix AI icon/logo (no sphere animation)

### 8. Redesign Secondary Pages
- Settings, Profile, Help, Discover, Prompts, StoryStudio: Apply same clean design language
- Remove glassmorphism cards, use simple bordered cards with white background
- Clean section headers, proper spacing

### 9. Update `tailwind.config.ts`
- Adjust shadow values to be subtle
- Keep animation utilities but with reduced intensity

### 10. Mobile Optimizations
- Sidebar: full-screen overlay with slide-in from left
- Input: bottom-fixed with safe area padding
- Touch-friendly action buttons
- Bottom-safe area handling preserved
- Smooth transitions

## Files to Modify
1. `src/index.css` - Complete design system overhaul
2. `src/pages/Index.tsx` - Main chat page layout and empty state
3. `src/pages/Auth.tsx` - Clean auth page
4. `src/components/AppSidebar.tsx` - Clean sidebar
5. `src/components/FloatingInputV2.tsx` - Clean input with inline action chips
6. `src/components/MessageBubbleV2.tsx` - Clean message rendering
7. `src/components/NoseSphere.tsx` - Simple logo component
8. `src/components/ThinkingIndicatorV2.tsx` - Clean loading indicator
9. `src/components/AIModelSelector.tsx` - Clean model dropdown
10. `src/components/EnhancedPlusMenu.tsx` - Simplified attachment/addon menu
11. `src/components/AddonChips.tsx` - Clean chip styling
12. `src/components/ToneSelector.tsx` - Simplified or removed
13. `tailwind.config.ts` - Updated shadow/animation values
14. `src/pages/Settings.tsx` - Clean settings layout
15. `src/pages/Profile.tsx` - Clean profile layout
16. `src/pages/Help.tsx` - Clean help layout
17. `src/pages/StoryStudio.tsx` - Clean story studio

## What Stays the Same
- All backend functionality (chat, edge functions, database)
- All hooks (useChat, useVoiceRecording, useImageUpload, etc.)
- Routing structure
- Authentication flow logic
- All AI model integrations
- Conversation history management
- Voice, image generation, and search features

## Implementation Order
1. Design system (CSS) first
2. Main chat page + input + messages
3. Sidebar
4. Auth page
5. Secondary pages
6. Polish and mobile testing

