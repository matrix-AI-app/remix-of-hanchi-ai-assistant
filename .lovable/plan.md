
# Complete Android-Native Redesign of Matrix AI

## Overview
Transform the entire Matrix AI frontend from a web-app feel to a native Android-like experience, inspired by the mobile apps of Claude, ChatGPT, Gemini, and Grok. This involves changing fonts to Android system fonts (Roboto), restructuring layouts for mobile-first touch interactions, removing the deleted BottomNavBar references that still exist in code, and redesigning every page to feel like a native Android application.

## Key Problems to Fix
- **BottomNavBar was deleted but still imported** in Settings, Profile, Help, Discover, Prompts, and StoryStudio pages -- these will cause errors
- Route `/` points to Auth instead of Chat -- the default route after login should be `/chat`
- Profile page still uses an emoji ("Messages sent" stat card)
- Fonts are web-oriented (Inter/Outfit) instead of Android-native (Roboto)
- Layouts feel like a web dashboard, not a mobile app
- The sidebar is too web-like -- needs to feel like an Android navigation drawer
- Input component and headers don't follow Android Material Design patterns

## Detailed Changes

### 1. Design System Overhaul (`src/index.css`)
- Switch primary font from Inter to **Roboto** (Google's Android system font)
- Import Roboto from Google Fonts (weights: 400, 500, 700)
- Update dark mode colors to match Android dark theme (pure black `#000` background option, Material You-inspired surfaces)
- Adjust spacing to follow 4dp/8dp Android grid
- Update component classes for Android feel: slightly sharper corners on some elements (Material Design uses 12-16dp radius), bottom sheets, etc.
- Remove remaining glass/glassmorphism references

### 2. Fix Broken Imports - Remove BottomNavBar References
Remove `<BottomNavBar />` usage and import from:
- `src/pages/Settings.tsx`
- `src/pages/Profile.tsx`  
- `src/pages/Help.tsx`
- `src/pages/Discover.tsx`
- `src/pages/Prompts.tsx`
- `src/pages/StoryStudio.tsx`

Also remove `pb-16 md:pb-0` padding that was for the bottom nav.

### 3. Fix App Routes (`src/App.tsx`)
- Change `/` route to redirect to `/chat` instead of Auth
- Auth should be at `/auth` only, with redirect logic handled inside `Index.tsx` (which already does this)

### 4. Redesign Chat Page (`src/pages/Index.tsx`)
- Header: Android-style top app bar with hamburger icon, centered "Matrix AI" title, and a "new chat" icon on the right -- like Gemini or Claude mobile
- Empty state: large centered greeting like "Hi, I'm Matrix AI" with a subtle logo, suggestion chips arranged in a 2-column grid (Android chip style with rounded corners and outlined borders)
- Input at bottom: Material Design 3 inspired -- rounded rectangle with attach and mic buttons, using Roboto font
- Remove the "mb-auto" on suggestion pills so they stay centered

### 5. Redesign Sidebar (`src/components/AppSidebar.tsx`)
- Full Android navigation drawer behavior: slides in from left with dark scrim overlay
- Header: user avatar + name at top with account switcher chevron
- Conversation list: clean Material-style list items with single-line title, no timestamps inline
- Footer: simple settings and sign-out links
- Use Roboto font throughout
- Add ripple-like press feedback (`active:bg-accent`)

### 6. Redesign Input (`src/components/FloatingInputV2.tsx`)
- Material Design 3 text field: rounded rectangle (not pill), subtle surface color background
- Attach (paperclip) on the left, mic on the right (when empty), send arrow on right (when has content)
- Remove the EnhancedPlusMenu from inline -- move add-ons to a separate toolbar or keep it as a bottom sheet trigger
- Consistent 48dp touch targets

### 7. Redesign Messages (`src/components/MessageBubbleV2.tsx`)
- User messages: Material-style rounded bubble with primary color background (subtle, not bold)
- AI messages: clean text with small avatar, no bubble -- just content flowing naturally
- Action buttons: Material icon buttons that appear on long-press or tap (not hover, since mobile)
- Always show action buttons on mobile instead of hover-only

### 8. Redesign Auth Page (`src/pages/Auth.tsx`)
- Android-style centered card with Roboto typography
- Material Design text fields with outlined borders
- Material "Filled Button" style for CTA
- Clean, minimal, professional

### 9. Redesign All Secondary Pages
**Settings** (`src/pages/Settings.tsx`):
- Android Settings-style list with section headers
- Material switches and sliders
- Remove tabs, use scrollable sections like Android settings app

**Profile** (`src/pages/Profile.tsx`):
- Android profile header with avatar, name, and email
- Stats as Material cards
- Remove emoji from stats, use Lucide icons
- List-style menu items (Security, Settings, Log Out) with chevrons

**Discover** (`src/pages/Discover.tsx`):
- Android-style cards with clean typography
- Category chips in horizontal scroll
- "Try it" buttons as Material outlined buttons

**Help** (`src/pages/Help.tsx`):
- Android expandable list style for FAQ
- Search bar at top
- Quick links as Material cards

**Prompts** (`src/pages/Prompts.tsx`):
- Material card grid
- Category tabs as scrollable chips
- Clean typography with Roboto

### 10. Model Selector (`src/components/AIModelSelector.tsx`)
- Android dropdown menu style
- Clean Roboto typography
- Material-style menu items

## Technical Details

### Files to Modify (17 files)
1. `src/index.css` -- Font swap to Roboto, Android color system, Material component styles
2. `src/App.tsx` -- Fix `/` route to redirect to `/chat`
3. `src/pages/Index.tsx` -- Android chat layout, centered empty state, Material header
4. `src/pages/Auth.tsx` -- Material Design login form
5. `src/components/AppSidebar.tsx` -- Android navigation drawer
6. `src/components/FloatingInputV2.tsx` -- Material text field input
7. `src/components/MessageBubbleV2.tsx` -- Always-visible actions on mobile, Material styling
8. `src/components/AIModelSelector.tsx` -- Material dropdown
9. `src/components/ThinkingIndicatorV2.tsx` -- Material loading indicator
10. `src/pages/Settings.tsx` -- Remove BottomNavBar, Android settings layout
11. `src/pages/Profile.tsx` -- Remove BottomNavBar + emoji, Android profile
12. `src/pages/Help.tsx` -- Remove BottomNavBar, Material FAQ
13. `src/pages/Discover.tsx` -- Remove BottomNavBar, Material cards
14. `src/pages/Prompts.tsx` -- Remove BottomNavBar, Material grid
15. `src/pages/StoryStudio.tsx` -- Remove BottomNavBar
16. `src/components/EnhancedPlusMenu.tsx` -- Material bottom sheet
17. `src/components/NoseSphere.tsx` -- Simple Material icon

### File to Delete
- `src/components/BottomNavBar.tsx` -- Already deleted but references remain

## Implementation Order
1. Fix critical bugs first (remove BottomNavBar imports, fix routes)
2. Design system (CSS font + colors)
3. Chat page + input + messages
4. Sidebar
5. Auth page
6. All secondary pages (Settings, Profile, Help, Discover, Prompts)
