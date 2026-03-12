import { useState } from "react";
import { Plus, X, Camera, Image as ImageIcon, FileText, Music, Video, Mic } from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { cn } from "@/lib/utils";
import { Globe, Lightbulb, Brain, GraduationCap, Shield } from "lucide-react";
import { motion } from "framer-motion";

export interface ActiveAddons {
  search?: boolean;
  thinking?: boolean;
  jailbreak?: boolean;
  deepResearch?: boolean;
  study?: boolean;
}

interface EnhancedPlusMenuProps {
  onAction?: (action: string, data?: any) => void;
  disabled?: boolean;
  activeAddons: ActiveAddons;
  onToggleAddon: (addon: keyof ActiveAddons, enabled: boolean) => void;
  onImageUpload?: () => void;
  onFileUpload?: () => void;
  onAudioUpload?: () => void;
  onVideoUpload?: () => void;
}

interface AddonItem {
  id: keyof ActiveAddons;
  icon: React.ReactNode;
  label: string;
  description: string;
  color?: string;
}

export const EnhancedPlusMenu = ({ 
  disabled, activeAddons, onToggleAddon, onImageUpload, onFileUpload, onAudioUpload, onVideoUpload,
}: EnhancedPlusMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const quickActions = [
    { icon: <Camera size={22} />, label: "Camera", color: "text-sky-500 bg-sky-500/10", onClick: () => { onImageUpload?.(); setIsOpen(false); } },
    { icon: <ImageIcon size={22} />, label: "Gallery", color: "text-emerald-500 bg-emerald-500/10", onClick: () => { onImageUpload?.(); setIsOpen(false); } },
    { icon: <Music size={22} />, label: "Audio", color: "text-violet-500 bg-violet-500/10", onClick: () => { onAudioUpload?.(); setIsOpen(false); } },
    { icon: <Video size={22} />, label: "Video", color: "text-rose-500 bg-rose-500/10", onClick: () => { onVideoUpload?.(); setIsOpen(false); } },
    { icon: <FileText size={22} />, label: "Files", color: "text-amber-500 bg-amber-500/10", onClick: () => { onFileUpload?.(); setIsOpen(false); } },
  ];

  const addonsSection: AddonItem[] = [
    { id: "search", icon: <Globe size={22} />, label: "Web Search", description: "Search the web for current info", color: "text-sky-500" },
    { id: "thinking", icon: <Lightbulb size={22} />, label: "Think Deeper", description: "Extended reasoning mode", color: "text-amber-500" },
    { id: "deepResearch", icon: <Brain size={22} />, label: "Deep Research", description: "Comprehensive analysis", color: "text-indigo-500" },
    { id: "study", icon: <GraduationCap size={22} />, label: "Study Mode", description: "Learn with quizzes", color: "text-emerald-500" },
    { id: "jailbreak", icon: <Shield size={22} />, label: "Unrestricted", description: "Remove content filters", color: "text-red-500" },
  ];

  const activeCount = Object.values(activeAddons).filter(Boolean).length;

  const handleAddonToggle = (id: keyof ActiveAddons, isActive: boolean) => {
    onToggleAddon(id, !isActive);
    try { navigator.vibrate?.(30); } catch {}
    setIsOpen(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon"
          className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground active:bg-accent flex-shrink-0 relative"
          disabled={disabled}>
          {isOpen ? <X size={20} /> : <Plus size={20} />}
          {activeCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-medium">
              {activeCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-10 pt-3 max-h-[70vh]">
        <div className="flex justify-center mb-4">
          <div className="w-10 h-1 bg-muted-foreground/20 rounded-full" />
        </div>

        {/* Quick attach */}
        <div className="px-4 pb-4 border-b border-border">
          <p className="text-[11px] font-medium text-muted-foreground px-1 pb-2.5 uppercase tracking-wider">Attach</p>
          <div className="flex items-center gap-2 overflow-x-auto">
            {quickActions.map((action, i) => (
              <motion.button key={i} onClick={action.onClick}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.2 }}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-accent active:bg-accent/80 transition-colors min-w-[64px]">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", action.color)}>
                  {action.icon}
                </div>
                <span className="text-[11px] font-medium text-foreground">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Add-ons */}
        <div className="px-2 pt-3 overflow-y-auto">
          <p className="text-[11px] font-medium text-muted-foreground px-4 pb-2 uppercase tracking-wider">Add-ons</p>
          {addonsSection.map((item, i) => {
            const isActive = activeAddons[item.id];
            return (
              <motion.button key={item.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.04, duration: 0.2 }}
                onClick={() => handleAddonToggle(item.id, !!isActive)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors text-left",
                  isActive ? "bg-primary/5" : "hover:bg-accent/50 active:bg-accent"
                )}>
                <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", isActive ? "bg-primary/10" : "bg-secondary", item.color)}>
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
                  isActive ? "bg-primary border-primary" : "border-muted-foreground/30"
                )}>
                  {isActive && <div className="w-2 h-2 bg-primary-foreground rounded-full" />}
                </div>
              </motion.button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
};
