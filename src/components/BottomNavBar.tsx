import { MessageSquare, Search, Wand2, Settings, BookOpen } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

interface BottomNavBarProps {
  onNewChat?: () => void;
}

const NAV_ITEMS = [
  { id: "chat", icon: MessageSquare, label: "Chat", path: "/chat" },
  { id: "discover", icon: Search, label: "Discover", path: "/discover" },
  { id: "prompts", icon: BookOpen, label: "Prompts", path: "/prompts" },
  { id: "create", icon: Wand2, label: "Create", path: "/story-studio" },
  { id: "settings", icon: Settings, label: "Settings", path: "/settings" },
];

export const BottomNavBar = ({ onNewChat }: BottomNavBarProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === "/chat") return location.pathname === "/chat" || location.pathname === "/";
    return location.pathname === path;
  };

  const handleClick = (item: typeof NAV_ITEMS[0]) => {
    if (item.id === "chat" && isActive(item.path) && onNewChat) {
      onNewChat();
    } else {
      navigate(item.path);
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border md:hidden">
      <div className="flex items-center justify-around h-14 px-2 pb-[env(safe-area-inset-bottom)]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <button
              key={item.id}
              onClick={() => handleClick(item)}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors min-w-[56px]",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.5} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
