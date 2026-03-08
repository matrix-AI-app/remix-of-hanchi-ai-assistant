

# Comprehensive Feature Expansion Plan

## Overview
This plan covers: conversation pinning UI, Collections page, moving Tools/Explore from plus menu to sidebar, manual memory management, admin dashboard, improved image upload, plus menu simplification, and several UX improvements.

## Changes

### 1. Conversation Pinning in Sidebar (`src/components/AppSidebar.tsx`)
- Add `pinned` field to the `Conversation` interface
- Add `onPinConversation` callback prop
- Show pinned conversations in a separate "Pinned" group at top
- Long-press (touch) or right-click context menu on conversations with options: Pin/Unpin, Delete
- Update `useConversationHistory.ts` to add `pinConversation(id, pinned)` method that updates the `pinned` column

### 2. Collections Page (`src/pages/Collections.tsx`)
- New page at `/collections` showing user's named collections
- Create/rename/delete collections
- Each collection shows saved items (messages, images, prompts) in a grid/list
- Add "Save to Collection" action in `MessageBubbleV2.tsx` message actions
- Route added to `App.tsx`

### 3. Simplify Plus Menu, Move Features to Sidebar
**`src/components/EnhancedPlusMenu.tsx`**:
- Remove the "Tools" section (Create Image, Prompt Library, Voice Translation) and "Explore" nav section
- Keep ONLY: quick attach (Camera, Gallery, Files) and Add-ons toggles
- This makes the plus menu fast and focused

**`src/components/AppSidebar.tsx`**:
- Add a full "Explore" section with links: Discover, Prompts, Gallery, Stickers, Story Studio, Custom GPT, Collections, What's New
- Add a "Tools" section: Create Image (opens modal), Voice Translation, Prompt Library
- Replace current quickLinks with the expanded nav

### 4. Manual Memory Management (`src/pages/Settings.tsx`)
- Add "Add Memory" button in the Memory section
- Show a dialog/form with fields: Key, Value, Category
- Calls `addMemory` from `useUserMemory` hook
- Already has delete functionality

### 5. Image Upload in Chat
- Already works via `FloatingInputV2` file input — verify it accepts images and passes base64 to chat
- Add a direct image paste handler (paste from clipboard) in the textarea

### 6. Admin Dashboard

**Database migration**:
- Create `admin_users` table: `id`, `user_id` (references auth.users), `created_at`
- Create `announcements` table: `id`, `title`, `content`, `is_active`, `created_at`, `created_by`
- Create `blocked_users` table: `id`, `user_id`, `reason`, `blocked_by`, `created_at`
- Create `flagged_users` table: `id`, `user_id`, `reason`, `flagged_by`, `created_at`
- Create `app_settings` table: `id`, `key` (unique), `value` (jsonb), `updated_at`
- RLS: admin_users readable by the user themselves; other admin tables use a `is_admin` security definer function

**Security definer function**:
```sql
create or replace function public.is_admin(_user_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = _user_id)
$$;
```

**Admin page** (`src/pages/Admin.tsx`):
- Protected route at `/admin` — checks `is_admin` via RPC on load, redirects non-admins
- Dashboard sections:
  - **Overview**: Total users, conversations, messages, images (counts via RPC or queries)
  - **User Management**: List users, flag/block/unblock users
  - **Announcements**: Create/edit/delete announcements shown to all users
  - **App Control**: Toggle maintenance mode via `app_settings`
  - **Content Moderation**: View flagged content
  - **Analytics**: Basic usage stats

**Announcement banner** in `src/pages/Index.tsx`:
- Fetch active announcements and show a dismissible banner at top of chat

### 7. Improve AI Responses (`supabase/functions/chat/index.ts`)
- Add user memory context to system prompt (already partially there)
- Add personalization based on user preferences (writing style, tone)
- Improve system prompt with better formatting instructions

### 8. App Performance
- Remove `AnimatePresence mode="wait"` from `App.tsx` routes — this blocks page transitions
- Use `React.lazy` + `Suspense` for secondary pages (Gallery, Settings, Profile, etc.)
- Reduce initial bundle by lazy-loading non-critical routes

### 9. Canvas Improvements (`src/components/CanvasMode.tsx`)
- Add syntax highlighting language selector
- Add "Run" button for code (shows output preview)
- Add version history (track edits within the session)
- Add "Save to Collection" action

## Files to Create
| File | Purpose |
|------|---------|
| `src/pages/Collections.tsx` | Collections management page |
| `src/pages/Admin.tsx` | Admin dashboard |

## Files to Modify
| File | Changes |
|------|---------|
| `src/components/AppSidebar.tsx` | Pinning UI, expanded nav, tools section |
| `src/components/EnhancedPlusMenu.tsx` | Strip to attachments + addons only |
| `src/components/FloatingInputV2.tsx` | Add clipboard paste handler for images |
| `src/hooks/useConversationHistory.ts` | Add `pinConversation` method, sort pinned first |
| `src/components/MessageBubbleV2.tsx` | Add "Save to Collection" action |
| `src/pages/Settings.tsx` | Add manual memory creation form |
| `src/pages/Index.tsx` | Show announcement banner, lazy optimizations |
| `src/App.tsx` | Add /collections and /admin routes, lazy load pages |
| `supabase/functions/chat/index.ts` | Better system prompt, personalization |
| `src/components/CanvasMode.tsx` | Enhanced canvas features |

## Database Migrations
1. `admin_users`, `announcements`, `blocked_users`, `flagged_users`, `app_settings` tables
2. `is_admin` security definer function
3. RLS policies using `is_admin()` for admin tables

## Implementation Order
1. Database migrations (admin tables, security function)
2. Simplify plus menu + move features to sidebar
3. Conversation pinning
4. Collections page
5. Manual memory management in Settings
6. Admin dashboard
7. Image paste in input
8. AI response improvements
9. Performance optimizations

