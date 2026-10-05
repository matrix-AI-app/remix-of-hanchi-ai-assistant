import { useState, useMemo } from "react";
import {
  Settings, LogOut, X, Plus, Search, Trash2, Hash, Pin, PinOff,
  Compass, Sparkles, Library, Film, ImagePlus, PanelLeftClose
} from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Input } from "./ui/input";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  title: string;
  updated_at: string | null;
  pinned?: boolean | null;
}

interface AppSidebarProps {
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onPinConversation?: (id: string, pinned: boolean) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  onClose: () => void;
  isOpen: boolean;
  onOpenPromptLibrary?: () => void;
  user?: {
    email?: string;
    user_metadata?: {
      full_name?: string;
      avatar_url?: string;
    };
  } | null;
}

export const AppSidebar = ({
  conversations, currentConversationId, onSelectConversation, onNewConversation,
  onDeleteConversation, onPinConversation, onOpenSettings, onSignOut, onClose,
  isOpen, onOpenPromptLibrary, user,
}: AppSidebarProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [longPressTimer, setLongPressTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  
  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    return conversations.filter(conv => conv.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [conversations, searchQuery]);

  const groupedConversations = useMemo(() => {
    const pinned = filteredConversations.filter(c => c.pinned);
    const unpinned = filteredConversations.filter(c => !c.pinned);
    const today = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
    const lastWeek = new Date(today); lastWeek.setDate(lastWeek.getDate()-7);
    const groups: { label: string; conversations: Conversation[] }[] = [];
    if (pinned.length > 0) groups.push({ label: "Pinned", conversations: pinned });
    const timeGroups: { label: string; conversations: Conversation[] }[] = [
      { label: 'Today', conversations: [] },
      { label: 'Yesterday', conversations: [] },
      { label: 'Previous 7 Days', conversations: [] },
      { label: 'Older', conversations: [] },
    ];
    unpinned.forEach(conv => {
      const date = conv.updated_at ? new Date(conv.updated_at) : new Date();
      date.setHours(0,0,0,0);
      if (date >= today) timeGroups[0].conversations.push(conv);
      else if (date >= yesterday) timeGroups[1].conversations.push(conv);
      else if (date >= lastWeek) timeGroups[2].conversations.push(conv);
      else timeGroups[3].conversations.push(conv);
    });
    return [...groups, ...timeGroups.filter(g => g.conversations.length > 0)];
  }, [filteredConversations]);

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setContextMenu({ id, x: e.clientX, y: e.clientY });
  };

  const handleTouchStart = (id: string) => {
    const timer = setTimeout(() => setContextMenu({ id, x: 150, y: 300 }), 500);
    setLongPressTimer(timer);
  };

  const handleTouchEnd = () => {
    if (longPressTimer) clearTimeout(longPressTimer);
    setLongPressTimer(null);
  };

  const closeContextMenu = () => setContextMenu(null);

  return (
    <>
      <div className={`fixed inset-y-0 left-0 z-50 w-[304px] pearl-shell bg-sidebar/90 backdrop-blur-2xl transform transition-transform duration-300 ease-out shadow-xl ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } md:relative md:translate-x-0 flex flex-col border-r border-sidebar-border`}>
        
        {/* Header */}
        <div className="p-4 pb-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 pl-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow"><Hash size={18} /></div>
              <div><p className="text-lg font-semibold text-foreground">Matrix AI</p><p className="text-[11px] text-muted-foreground">A calmer thinking space</p></div>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden h-8 w-8 rounded-full text-muted-foreground">
              <X size={18} />
            </Button>
          </div>
          <Button onClick={onNewConversation}
            className="w-full flex items-center justify-center gap-2 h-11 rounded-2xl bg-gradient-primary text-primary-foreground hover:opacity-90 text-sm font-semibold active:scale-[0.98] transition-all shadow-glow"
            variant="default">
             <Plus size={18} /> New chat
          </Button>
        </div>

        <div className="px-3 pb-3">
          <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Explore</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Discover", icon: Compass, color: "text-sky-400", path: "/discover" },
              { label: "Prompt library", icon: Library, color: "text-violet-400", path: "/prompts" },
              { label: "Image studio", icon: ImagePlus, color: "text-emerald-400", path: "/gallery" },
              { label: "Video studio", icon: Film, color: "text-amber-400", path: "/story-studio" },
            ].map((item) => {
              const Icon = item.icon;
              return <button key={item.label} onClick={() => { navigate(item.path); onClose(); }} className="flex items-center gap-2 rounded-2xl border border-sidebar-border bg-card/40 px-2.5 py-2.5 text-left text-xs font-medium text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:-translate-y-0.5">
                <Icon size={15} className={item.color} /><span className="truncate">{item.label}</span>
              </button>;
            })}
          </div>
        </div>

        {/* Search */}
        {conversations.length > 3 && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
               <Input placeholder="Search conversations" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                 className="pl-9 h-10 text-sm rounded-xl bg-sidebar-accent border-sidebar-border focus-visible:ring-1" />
            </div>
          </div>
        )}

        {/* Conversations */}
        <ScrollArea className="flex-1 px-2">
          {groupedConversations.length > 0 ? (
            groupedConversations.map((group, i) => (
              <div key={i} className="mb-2">
                 <div className="text-[10px] font-semibold text-muted-foreground px-2 py-2 uppercase tracking-[0.16em] flex items-center gap-1.5">
                  {group.label === "Pinned" && <Pin size={9} className="text-primary" />}
                  {group.label}
                </div>
                <div className="space-y-px">
                  {group.conversations.map((conv) => (
                    <div key={conv.id}
                      className={cn(
                        "group flex items-center w-full text-left px-3 py-3 rounded-2xl transition-all cursor-pointer text-sm active:scale-[0.98]",
                        currentConversationId === conv.id
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-foreground'
                      )}
                      onClick={() => onSelectConversation(conv.id)}
                      onContextMenu={(e) => handleContextMenu(e, conv.id)}
                      onTouchStart={() => handleTouchStart(conv.id)}
                      onTouchEnd={handleTouchEnd}
                      onTouchMove={handleTouchEnd}>
                       {conv.pinned && <Pin size={13} className="mr-2 shrink-0 text-primary" />}
                       <span className="truncate flex-1 text-sm">{conv.title}</span>
                      <Button variant="ghost" size="icon"
                        className="h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 px-4">
              <p className="text-sm text-muted-foreground">{searchQuery ? 'No results' : 'No conversations yet'}</p>
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="p-3 border-t border-sidebar-border space-y-1">
          <button onClick={onOpenSettings}
             className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
             <Settings size={18} /> Settings
          </button>
          <button onClick={onSignOut}
             className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-sidebar-foreground hover:text-destructive hover:bg-sidebar-accent transition-colors">
             <LogOut size={18} /> Sign out
          </button>
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-foreground flex-shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs text-muted-foreground truncate">{user?.email}</span>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={closeContextMenu} />
          <div className="fixed z-[61] bg-popover border border-border rounded-xl shadow-lg py-1 w-40"
            style={{ left: contextMenu.x, top: contextMenu.y }}>
            <button onClick={() => {
              const conv = conversations.find(c => c.id === contextMenu.id);
              onPinConversation?.(contextMenu.id, !conv?.pinned);
              closeContextMenu();
            }} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors">
              {conversations.find(c => c.id === contextMenu.id)?.pinned ? <PinOff size={14} /> : <Pin size={14} />}
              {conversations.find(c => c.id === contextMenu.id)?.pinned ? "Unpin" : "Pin"}
            </button>
            <button onClick={() => { onDeleteConversation(contextMenu.id); closeContextMenu(); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-accent transition-colors">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </>
      )}
    </>
  );
};
