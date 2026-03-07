import { useState } from "react";
import { 
  Plus, X, Camera, Image as ImageIcon, FileText, Wand2, Lightbulb, 
  Globe, Sticker, Shield, Mic, Brain, 
  GraduationCap, Bot, Compass, BookOpen, PenTool
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { Dialog, DialogContent } from "./ui/dialog";
import { ImageGenerationModal } from "./ImageGenerationModal";
import { VoiceTranslationPanel } from "./VoiceTranslationPanel";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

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
}

interface MenuItem {
  id: keyof ActiveAddons | string;
  icon: React.ReactNode;
  label: string;
  description: string;
  isToggle?: boolean;
  isModal?: boolean;
  isNav?: boolean;
  color?: string;
}

export const EnhancedPlusMenu = ({ 
  onAction, 
  disabled, 
  activeAddons,
  onToggleAddon,
  onImageUpload,
  onFileUpload
}: EnhancedPlusMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showImageGen, setShowImageGen] = useState(false);
  const [stickerMode, setStickerMode] = useState(false);
  const navigate = useNavigate();

  const quickActions: { icon: React.ReactNode; label: string; onClick: () => void }[] = [
    { icon: <Camera size={20} />, label: "Camera", onClick: () => { onImageUpload?.(); setIsOpen(false); } },
    { icon: <ImageIcon size={20} />, label: "Gallery", onClick: () => { onImageUpload?.(); setIsOpen(false); } },
    { icon: <FileText size={20} />, label: "Files", onClick: () => { onFileUpload?.(); setIsOpen(false); } },
  ];

  const toolsSection: MenuItem[] = [
    { id: "create_image", icon: <Wand2 size={20} />, label: "Create Image", description: "Generate AI images from text", isModal: true, color: "text-violet-500" },
    { id: "prompt_library", icon: <Lightbulb size={20} />, label: "Prompt Library", description: "Browse prompt templates", isModal: true, color: "text-amber-500" },
    { id: "voice_translate", icon: <Mic size={20} />, label: "Voice Translation", description: "Translate between languages", isModal: true, color: "text-cyan-500" },
  ];

  const addonsSection: MenuItem[] = [
    { id: "search", icon: <Globe size={20} />, label: "Web Search", description: "Search the web for current info", isToggle: true, color: "text-sky-500" },
    { id: "thinking", icon: <Lightbulb size={20} />, label: "Think Deeper", description: "Extended reasoning mode", isToggle: true, color: "text-amber-500" },
    { id: "deepResearch", icon: <Brain size={20} />, label: "Deep Research", description: "Comprehensive analysis", isToggle: true, color: "text-indigo-500" },
    { id: "study", icon: <GraduationCap size={20} />, label: "Study Mode", description: "Learn with quizzes", isToggle: true, color: "text-emerald-500" },
    { id: "jailbreak", icon: <Shield size={20} />, label: "Unrestricted", description: "Remove content filters", isToggle: true, color: "text-red-500" },
  ];

  const navSection = [
    { icon: <Compass size={20} />, label: "Discover", onClick: () => { navigate("/discover"); setIsOpen(false); } },
    { icon: <Bot size={20} />, label: "Custom GPT", onClick: () => { navigate("/custom-gpt"); setIsOpen(false); } },
    { icon: <PenTool size={20} />, label: "Story Studio", onClick: () => { navigate("/story-studio"); setIsOpen(false); } },
    { icon: <Sticker size={20} />, label: "Sticker Studio", onClick: () => { navigate("/sticker-studio"); setIsOpen(false); } },
  ];

  const handleItemClick = (item: MenuItem) => {
    if (item.isToggle) {
      const addonKey = item.id as keyof ActiveAddons;
      onToggleAddon(addonKey, !activeAddons[addonKey]);
      return;
    }

    if (item.isModal) {
      if (item.id === "create_image") {
        setStickerMode(false);
        setShowImageGen(true);
        setIsOpen(false);
      } else if (item.id === "create_sticker") {
        setStickerMode(true);
        setShowImageGen(true);
        setIsOpen(false);
      } else if (item.id === "voice_translate") {
        setShowTranslation(true);
        setIsOpen(false);
      }
      return;
    }
  };

  const activeCount = Object.values(activeAddons).filter(Boolean).length;

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full text-muted-foreground hover:text-foreground active:bg-accent flex-shrink-0 relative"
            disabled={disabled}
          >
            {isOpen ? <X size={20} /> : <Plus size={20} />}
            {activeCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-medium">
                {activeCount}
              </span>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-10 pt-3 max-h-[80vh]">
          <div className="flex justify-center mb-4">
            <div className="w-10 h-1 bg-muted-foreground/20 rounded-full" />
          </div>

          {/* Quick attach */}
          <div className="flex items-center gap-3 px-5 pb-4 border-b border-border">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className="flex flex-col items-center gap-1.5 p-3 rounded-2xl hover:bg-accent active:bg-accent/80 transition-colors flex-1"
              >
                <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground">
                  {action.icon}
                </div>
                <span className="text-xs font-medium text-foreground">{action.label}</span>
              </button>
            ))}
          </div>

          <div className="overflow-y-auto max-h-[55vh]">
            {/* Tools */}
            <div className="px-2 pt-3">
              <p className="text-[11px] font-medium text-muted-foreground px-4 pb-2 uppercase tracking-wider">Tools</p>
              {toolsSection.map((item) => (
                <button key={item.id} onClick={() => handleItemClick(item)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-accent/50 active:bg-accent rounded-2xl transition-colors text-left">
                  <div className={cn("w-10 h-10 rounded-xl bg-secondary flex items-center justify-center", item.color)}>
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </button>
              ))}
            </div>

            {/* Add-ons */}
            <div className="px-2 pt-2">
              <p className="text-[11px] font-medium text-muted-foreground px-4 pb-2 uppercase tracking-wider">Add-ons</p>
              {addonsSection.map((item) => {
                const addonKey = item.id as keyof ActiveAddons;
                const isActive = activeAddons[addonKey];
                return (
                  <button key={item.id} onClick={() => handleItemClick(item)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors text-left",
                      isActive ? "bg-primary/5" : "hover:bg-accent/50 active:bg-accent"
                    )}>
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", isActive ? "bg-primary/10" : "bg-secondary", item.color)}>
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
                  </button>
                );
              })}
            </div>

            {/* Navigate */}
            <div className="px-2 pt-2 pb-2">
              <p className="text-[11px] font-medium text-muted-foreground px-4 pb-2 uppercase tracking-wider">Explore</p>
              <div className="grid grid-cols-2 gap-1.5 px-2">
                {navSection.map((item, i) => (
                  <button key={i} onClick={item.onClick}
                    className="flex items-center gap-2.5 px-3 py-3 rounded-2xl hover:bg-accent/50 active:bg-accent transition-colors text-left">
                    <span className="text-muted-foreground">{item.icon}</span>
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Image/Sticker Generation Modal */}
      <Dialog open={showImageGen} onOpenChange={setShowImageGen}>
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-0">
          <ImageGenerationModal 
            onImageGenerated={(url) => {
              onAction?.("image_generated", url);
              setShowImageGen(false);
            }}
            defaultStickerMode={stickerMode}
          />
        </DialogContent>
      </Dialog>

      {/* Voice Translation Modal */}
      <Dialog open={showTranslation} onOpenChange={setShowTranslation}>
        <DialogContent className="sm:max-w-md p-0 bg-transparent border-none">
          <VoiceTranslationPanel onClose={() => setShowTranslation(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
};
