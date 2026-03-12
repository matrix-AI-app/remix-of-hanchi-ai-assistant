import { useState, useMemo } from "react";
import { 
  Settings, LogOut, X, Plus, Search, Trash2, Hash, Compass, BookOpen, 
  ImageIcon, Sticker, Pin, PinOff, Wand2, Mic, Lightbulb, FolderOpen,
  Sparkles, Bot, PenTool, Star, ChevronDown, ChevronRight
} from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Input } from "./ui/input";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "./ui/dialog";
import { ImageGenerationModal } from "./ImageGenerationModal";
import { VoiceTranslationPanel } from "./VoiceTranslationPanel";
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
  const [showImageGen, setShowImageGen] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [longPressTimer, setLongPressTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [exploreExpanded, setExploreExpanded] = useState(false);
  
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

  const exploreLinks = [
    { icon: <Compass size={16} />, label: "Discover", color: "text-sky-500", onClick: () => { navigate("/discover"); onClose(); } },
    { icon: <BookOpen size={16} />, label: "Prompts", color: "text-amber-500", onClick: () => { navigate("/prompts"); onClose(); } },
    { icon: <ImageIcon size={16} />, label: "Gallery", color: "text-emerald-500", onClick: () => { navigate("/gallery"); onClose(); } },
    { icon: <Sticker size={16} />, label: "Stickers", color: "text-pink-500", onClick: () => { navigate("/sticker-studio"); onClose(); } },
    { icon: <PenTool size={16} />, label: "Stories", color: "text-violet-500", onClick: () => { navigate("/story-studio"); onClose(); } },
    { icon: <Bot size={16} />, label: "Custom GPT", color: "text-indigo-500", onClick: () => { navigate("/custom-gpt"); onClose(); } },
    { icon: <FolderOpen size={16} />, label: "Collections", color: "text-orange-500", onClick: () => { navigate("/collections"); onClose(); } },
    { icon: <Star size={16} />, label: "What's New", color: "text-yellow-500", onClick: () => { navigate("/whats-new"); onClose(); } },
  ];

  const toolLinks = [
    { icon: <Wand2 size={16} />, label: "Create Image", color: "text-rose-500", onClick: () => setShowImageGen(true) },
    { icon: <Mic size={16} />, label: "Voice Translate", color: "text-cyan-500", onClick: () => setShowTranslation(true) },
    { icon: <Lightbulb size={16} />, label: "Prompt Library", color: "text-amber-500", onClick: () => { onOpenPromptLibrary?.(); onClose(); } },
  ];

  return (
    <>
      <div className={`fixed inset-y-0 left-0 z-50 w-[300px] bg-background transform transition-transform duration-250 ease-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } md:relative md:translate-x-0 flex flex-col border-r border-border`}>
        {/* Header with gradient avatar ring */}
        <div className="p-4 pb-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-br from-primary to-primary/50 flex-shrink-0">
                <div className="w-full h-full rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                  {userName.charAt(0).toUpperCase()}
                </div>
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
          <Button onClick={onNewConversation}
            className="w-full flex items-center justify-center gap-2 h-11 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium active:scale-[0.98] transition-all group/new"
            variant="default">
            <Plus size={18} /> New chat
          </Button>
        </div>

        {/* Tools & Explore */}
        <div className="px-3 pb-2 space-y-1">
          <div>
            <button onClick={() => setToolsExpanded(!toolsExpanded)}
              className="flex items-center gap-2 w-full px-2 py-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
              {toolsExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              Tools
              {toolsExpanded && <div className="h-px flex-1 bg-primary/20 ml-1" />}
            </button>
            {toolsExpanded && (
              <div className="flex flex-wrap gap-1.5 px-1 pb-2 animate-fade-in">
                {toolLinks.map((link, i) => (
                  <button key={i} onClick={link.onClick}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium",
                      "bg-secondary hover:bg-accent active:scale-[0.96] transition-all hover:translate-x-0.5",
                      link.color
                    )}>
                    {link.icon}
                    <span className="text-foreground">{link.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <button onClick={() => setExploreExpanded(!exploreExpanded)}
              className="flex items-center gap-2 w-full px-2 py-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
              {exploreExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              Explore
              {exploreExpanded && <div className="h-px flex-1 bg-primary/20 ml-1" />}
            </button>
            {exploreExpanded && (
              <div className="flex flex-wrap gap-1.5 px-1 pb-2 animate-fade-in">
                {exploreLinks.map((link, i) => (
                  <button key={i} onClick={link.onClick}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium",
                      "bg-secondary hover:bg-accent active:scale-[0.96] transition-all hover:translate-x-0.5",
                      link.color
                    )}>
                    {link.icon}
                    <span className="text-foreground">{link.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-b border-border mx-3" />

        {conversations.length > 3 && (
          <div className="px-4 py-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search conversations..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 text-sm rounded-full bg-secondary border-0 focus-visible:ring-1" />
            </div>
          </div>
        )}

        <ScrollArea className="flex-1 px-2">
          {groupedConversations.length > 0 ? (
            groupedConversations.map((group, i) => (
              <div key={i} className="mb-3">
                <div className="text-[11px] font-medium text-muted-foreground px-3 py-2 uppercase tracking-wider flex items-center gap-2">
                  {group.label === "Pinned" && <Pin size={10} className="text-primary" />}
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.conversations.map((conv) => (
                    <div key={conv.id}
                      className={cn(
                        "group flex items-center w-full text-left px-3 py-3 rounded-2xl transition-all cursor-pointer text-sm active:scale-[0.98]",
                        currentConversationId === conv.id
                          ? 'bg-accent text-foreground font-medium'
                          : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground hover:translate-x-0.5'
                      )}
                      onClick={() => onSelectConversation(conv.id)}
                      onContextMenu={(e) => handleContextMenu(e, conv.id)}
                      onTouchStart={() => handleTouchStart(conv.id)}
                      onTouchEnd={handleTouchEnd}
                      onTouchMove={handleTouchEnd}>
                      {conv.pinned ? (
                        <Pin size={14} className="mr-3 flex-shrink-0 text-primary opacity-80" />
                      ) : (
                        <Hash size={14} className="mr-3 flex-shrink-0 opacity-40" />
                      )}
                      <span className="truncate flex-1 text-[13px]">{conv.title}</span>
                      <Button variant="ghost" size="icon"
                        className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}>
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

        {/* Footer with version */}
        <div className="p-3 border-t border-border space-y-1">
          <button onClick={onOpenSettings}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm text-muted-foreground hover:text-foreground hover:bg-accent active:bg-accent/80 transition-colors">
            <Settings size={18} /> Settings
          </button>
          <button onClick={onSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm text-muted-foreground hover:text-destructive hover:bg-accent active:bg-accent/80 transition-colors">
            <LogOut size={18} /> Sign out
          </button>
          <p className="text-center text-[10px] text-muted-foreground/40 pt-1">Matrix AI v2.0</p>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={closeContextMenu} />
          <div className="fixed z-[61] bg-popover border border-border rounded-2xl shadow-lg py-1 w-44"
            style={{ left: contextMenu.x, top: contextMenu.y }}>
            <button onClick={() => {
              const conv = conversations.find(c => c.id === contextMenu.id);
              onPinConversation?.(contextMenu.id, !conv?.pinned);
              closeContextMenu();
            }} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-accent transition-colors">
              {conversations.find(c => c.id === contextMenu.id)?.pinned ? <PinOff size={14} /> : <Pin size={14} />}
              {conversations.find(c => c.id === contextMenu.id)?.pinned ? "Unpin" : "Pin to top"}
            </button>
            <button onClick={() => { onDeleteConversation(contextMenu.id); closeContextMenu(); }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-destructive hover:bg-accent transition-colors">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </>
      )}

      <Dialog open={showImageGen} onOpenChange={setShowImageGen}>
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-0">
          <ImageGenerationModal onImageGenerated={() => setShowImageGen(false)} />
        </DialogContent>
      </Dialog>
      <Dialog open={showTranslation} onOpenChange={setShowTranslation}>
        <DialogContent className="sm:max-w-md p-0 bg-transparent border-none">
          <VoiceTranslationPanel onClose={() => setShowTranslation(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
};
