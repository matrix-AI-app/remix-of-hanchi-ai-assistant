import { useState, useMemo } from "react";
import { MessageSquare, Settings, LogOut, X, Plus, Search, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Input } from "./ui/input";
import { useNavigate } from "react-router-dom";

interface Conversation {
  id: string;
  title: string;
  updated_at: string | null;
}

interface AppSidebarProps {
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  onClose: () => void;
  isOpen: boolean;
  user?: {
    email?: string;
    user_metadata?: {
      full_name?: string;
      avatar_url?: string;
    };
  } | null;
}

export const AppSidebar = ({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onOpenSettings,
  onSignOut,
  onClose,
  isOpen,
  user,
}: AppSidebarProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  
  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    return conversations.filter(conv => conv.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [conversations, searchQuery]);

  const groupedConversations = useMemo(() => {
    const today = new Date(); today.setHours(0,0,0,0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
    const lastWeek = new Date(today); lastWeek.setDate(lastWeek.getDate()-7);

    const groups: { label: string; conversations: Conversation[] }[] = [
      { label: 'Today', conversations: [] },
      { label: 'Yesterday', conversations: [] },
      { label: 'Previous 7 Days', conversations: [] },
      { label: 'Older', conversations: [] },
    ];

    filteredConversations.forEach(conv => {
      const date = conv.updated_at ? new Date(conv.updated_at) : new Date();
      date.setHours(0,0,0,0);
      if (date >= today) groups[0].conversations.push(conv);
      else if (date >= yesterday) groups[1].conversations.push(conv);
      else if (date >= lastWeek) groups[2].conversations.push(conv);
      else groups[3].conversations.push(conv);
    });

    return groups.filter(g => g.conversations.length > 0);
  }, [filteredConversations]);

  return (
    <div className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-sidebar-background transform transition-transform duration-200 ease-out ${
      isOpen ? 'translate-x-0' : '-translate-x-full'
    } md:relative md:translate-x-0 flex flex-col border-r border-sidebar-border`}>
      {/* Header */}
      <div className="p-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={onNewConversation}
          className="flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <Plus size={16} /> New chat
        </Button>
        <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden h-8 w-8 rounded-lg text-sidebar-foreground">
          <X size={16} />
        </Button>
      </div>

      {/* Search */}
      {conversations.length > 3 && (
        <div className="px-3 pb-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs rounded-lg bg-sidebar-accent border-0 focus-visible:ring-1"
            />
          </div>
        </div>
      )}

      {/* Conversations List */}
      <ScrollArea className="flex-1 px-2">
        {groupedConversations.length > 0 ? (
          groupedConversations.map((group, i) => (
            <div key={i} className="mb-3">
              <div className="text-[11px] font-medium text-muted-foreground px-2 py-1.5">{group.label}</div>
              <div className="space-y-0.5">
                {group.conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`group flex items-center w-full text-left px-2 py-2 rounded-lg transition-colors cursor-pointer text-sm ${
                      currentConversationId === conv.id
                        ? 'bg-sidebar-accent text-sidebar-foreground font-medium'
                        : 'text-sidebar-foreground hover:bg-sidebar-accent/60'
                    }`}
                    onClick={() => onSelectConversation(conv.id)}
                  >
                    <span className="truncate flex-1 text-[13px]">{conv.title}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 rounded opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 px-4">
            <MessageSquare size={18} className="mx-auto mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">{searchQuery ? 'No results' : 'No conversations yet'}</p>
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      <div className="p-2 border-t border-sidebar-border space-y-1">
        <button 
          onClick={() => { navigate("/discover"); onClose(); }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <MessageSquare size={14} /> Explore features
        </button>
        <button 
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <Settings size={14} /> Settings
        </button>
        
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-semibold flex-shrink-0">
            {userName.charAt(0).toUpperCase()}
          </div>
          <span className="text-[13px] font-medium text-sidebar-foreground truncate flex-1">{userName}</span>
          <Button variant="ghost" size="icon" onClick={onSignOut} className="h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive flex-shrink-0">
            <LogOut size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
};
