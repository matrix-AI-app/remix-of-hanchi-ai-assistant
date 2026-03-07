import { useState, useMemo } from "react";
import { Settings, LogOut, X, Plus, Search, Trash2, Hash, Compass, BookOpen, ImageIcon, Sticker } from "lucide-react";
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

  const quickLinks = [
    { icon: <Compass size={18} />, label: "Discover", onClick: () => { navigate("/discover"); onClose(); } },
    { icon: <BookOpen size={18} />, label: "Prompts", onClick: () => { navigate("/prompts"); onClose(); } },
    { icon: <ImageIcon size={18} />, label: "Gallery", onClick: () => { navigate("/gallery"); onClose(); } },
    { icon: <Sticker size={18} />, label: "Stickers", onClick: () => { navigate("/sticker-studio"); onClose(); } },
  ];

  return (
    <div className={`fixed inset-y-0 left-0 z-50 w-[300px] bg-background transform transition-transform duration-250 ease-out ${
      isOpen ? 'translate-x-0' : '-translate-x-full'
    } md:relative md:translate-x-0 flex flex-col border-r border-border`}>
      {/* Header with user info */}
      <div className="p-4 pb-3">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-foreground flex items-center justify-center text-background text-sm font-medium flex-shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{userName}</p>
              <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="md:hidden h-10 w-10 rounded-full text-muted-foreground active:bg-accent">
            <X size={20} />
          </Button>
        </div>

        <Button
          onClick={onNewConversation}
          className="w-full flex items-center justify-center gap-2 h-11 rounded-full bg-secondary text-foreground hover:bg-accent text-sm font-medium active:scale-[0.98] transition-all"
          variant="ghost"
        >
          <Plus size={18} /> New chat
        </Button>
      </div>

      {/* Quick links */}
      <div className="px-3 pb-2 flex gap-1">
        {quickLinks.map((link, i) => (
          <button
            key={i}
            onClick={link.onClick}
            className="flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent active:bg-accent/80 transition-colors text-[11px]"
          >
            {link.icon}
            <span>{link.label}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      {conversations.length > 3 && (
        <div className="px-4 pb-3">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 text-sm rounded-full bg-secondary border-0 focus-visible:ring-1"
            />
          </div>
        </div>
      )}

      {/* Conversations List */}
      <ScrollArea className="flex-1 px-2">
        {groupedConversations.length > 0 ? (
          groupedConversations.map((group, i) => (
            <div key={i} className="mb-4">
              <div className="text-[11px] font-medium text-muted-foreground px-3 py-2 uppercase tracking-wider">{group.label}</div>
              <div className="space-y-0.5">
                {group.conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`group flex items-center w-full text-left px-3 py-3 rounded-2xl transition-colors cursor-pointer text-sm active:scale-[0.98] ${
                      currentConversationId === conv.id
                        ? 'bg-accent text-foreground font-medium'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    }`}
                    onClick={() => onSelectConversation(conv.id)}
                  >
                    <Hash size={14} className="mr-3 flex-shrink-0 opacity-40" />
                    <span className="truncate flex-1 text-[13px]">{conv.title}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10 px-4">
            <p className="text-sm text-muted-foreground">{searchQuery ? 'No results' : 'No conversations yet'}</p>
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      <div className="p-3 border-t border-border space-y-1">
        <button 
          onClick={onOpenSettings}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm text-muted-foreground hover:text-foreground hover:bg-accent active:bg-accent/80 transition-colors"
        >
          <Settings size={18} /> Settings
        </button>
        
        <button 
          onClick={onSignOut}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm text-muted-foreground hover:text-destructive hover:bg-accent active:bg-accent/80 transition-colors"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </div>
  );
};
