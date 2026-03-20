import { useState, useMemo } from "react";
import { 
  Settings, LogOut, X, Plus, Search, Trash2, Hash,
  Pin, PinOff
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
      <div className={`fixed inset-y-0 left-0 z-50 w-[280px] bg-background transform transition-transform duration-200 ease-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } md:relative md:translate-x-0 flex flex-col border-r border-border`}>
        
        {/* Header */}
        <div className="p-3 pb-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-foreground pl-1">Matrix AI</span>
            <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden h-8 w-8 rounded-full text-muted-foreground">
              <X size={18} />
            </Button>
          </div>
          <Button onClick={onNewConversation}
            className="w-full flex items-center justify-center gap-2 h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium active:scale-[0.98] transition-all"
            variant="default">
            <Plus size={16} /> New chat
          </Button>
        </div>

        {/* Search */}
        {conversations.length > 3 && (
          <div className="px-3 pb-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 text-sm rounded-xl bg-muted border-0 focus-visible:ring-1" />
            </div>
          </div>
        )}

        {/* Conversations */}
        <ScrollArea className="flex-1 px-2">
          {groupedConversations.length > 0 ? (
            groupedConversations.map((group, i) => (
              <div key={i} className="mb-2">
                <div className="text-[11px] font-medium text-muted-foreground px-2 py-1.5 uppercase tracking-wider flex items-center gap-1.5">
                  {group.label === "Pinned" && <Pin size={9} className="text-primary" />}
                  {group.label}
                </div>
                <div className="space-y-px">
                  {group.conversations.map((conv) => (
                    <div key={conv.id}
                      className={cn(
                        "group flex items-center w-full text-left px-2.5 py-2.5 rounded-xl transition-colors cursor-pointer text-sm active:scale-[0.98]",
                        currentConversationId === conv.id
                          ? 'bg-accent text-foreground'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                      )}
                      onClick={() => onSelectConversation(conv.id)}
                      onContextMenu={(e) => handleContextMenu(e, conv.id)}
                      onTouchStart={() => handleTouchStart(conv.id)}
                      onTouchEnd={handleTouchEnd}
                      onTouchMove={handleTouchEnd}>
                      <span className="truncate flex-1 text-[13px]">{conv.title}</span>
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
        <div className="p-2 border-t border-border space-y-0.5">
          <button onClick={onOpenSettings}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
            <Settings size={16} /> Settings
          </button>
          <button onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:text-destructive hover:bg-accent transition-colors">
            <LogOut size={16} /> Sign out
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
