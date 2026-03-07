import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Mic, Loader2, X, ArrowUp, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useImageUpload } from "@/hooks/useImageUpload";
import { EnhancedPlusMenu, ActiveAddons } from "./EnhancedPlusMenu";
import { AddonChips } from "./AddonChips";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface FloatingInputV2Props {
  onSend: (message: string, images?: string[], addons?: ActiveAddons) => void;
  disabled?: boolean;
  language?: string;
  placeholder?: string;
  onPromptLibrary?: () => void;
}

export const FloatingInputV2 = ({ 
  onSend, 
  disabled, 
  language = "en",
  placeholder = "Message Matrix AI...",
  onPromptLibrary,
}: FloatingInputV2Props) => {
  const [input, setInput] = useState("");
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      // Ctrl+K or Cmd+K -> prompt library
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onPromptLibrary?.();
      }
      // Ctrl+N or Cmd+N -> would need parent handler
      // / to focus input (when not already focused)
      if (e.key === '/' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [onPromptLibrary]);
  
  const { isRecording, isTranscribing, startRecording, stopRecording } = useVoiceRecording(language);
  const { imagePreview, imageBase64, isUploading, handleImageUpload, clearImage } = useImageUpload();

  const handleSubmit = () => {
    if (!input.trim() && !imageBase64) return;
    
    const images = imageBase64 ? [imageBase64] : undefined;
    onSend(input.trim(), images, activeAddons);
    setInput("");
    clearImage();
    
    if (textareaRef.current) {
      textareaRef.current.style.height = "44px";
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleVoiceClick = async () => {
    if (isRecording) {
      const text = await stopRecording();
      if (text) {
        setInput(prev => prev + (prev ? " " : "") + text);
      }
    } else {
      startRecording();
    }
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleImageUpload(file);
    }
  };

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "44px";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 160) + "px";
    }
  };

  const handleToggleAddon = (addon: keyof ActiveAddons, enabled: boolean) => {
    setActiveAddons(prev => ({ ...prev, [addon]: enabled }));
    
    const addonNames: Record<keyof ActiveAddons, string> = {
      search: "Web Search",
      thinking: "Thinking Mode",
      jailbreak: "Unrestricted Mode",
      deepResearch: "Deep Research",
      study: "Study Mode",
    };
    
    toast({
      title: enabled ? `${addonNames[addon]} enabled` : `${addonNames[addon]} disabled`,
    });
  };

  const handleRemoveAddon = (addon: keyof ActiveAddons) => {
    setActiveAddons(prev => ({ ...prev, [addon]: false }));
  };

  const handleAction = (action: string, data?: any) => {
    if (action === "prompt_library") {
      onPromptLibrary?.();
    }
  };

  const hasContent = input.trim() || imageBase64;

  return (
    <div className="w-full space-y-2">
      <AddonChips activeAddons={activeAddons} onRemove={handleRemoveAddon} />

      <div className={cn(
        "relative bg-secondary rounded-3xl border transition-colors duration-150",
        hasContent ? "border-border" : "border-transparent"
      )}>
        {/* Image Preview */}
        {imagePreview && (
          <div className="px-4 pt-3 pb-1">
            <div className="relative inline-block">
              <img 
                src={imagePreview}
                alt="Upload preview" 
                className="h-16 w-16 rounded-2xl object-cover"
              />
              <button
                onClick={clearImage}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-foreground text-background rounded-full flex items-center justify-center"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-end gap-1 px-2 py-1.5">
          {/* Plus Menu */}
          <EnhancedPlusMenu
            disabled={disabled}
            activeAddons={activeAddons}
            onToggleAddon={handleToggleAddon}
            onImageUpload={handleImageClick}
            onFileUpload={handleImageClick}
            onAction={handleAction}
          />

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,audio/*,.pdf,.doc,.docx,.txt"
            className="hidden"
          />

          {/* Textarea */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                adjustTextareaHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              className="w-full bg-transparent border-none focus:ring-0 focus:outline-none resize-none py-2.5 px-1 text-foreground placeholder-muted-foreground text-[15px] leading-relaxed max-h-[160px] scrollbar-thin"
              rows={1}
              style={{ minHeight: '44px', fontFamily: "'Roboto', system-ui, sans-serif" }}
            />
          </div>
          
          {/* Right buttons */}
          <div className="flex items-center gap-0.5 pb-0.5">
            {!hasContent && (
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-10 w-10 rounded-full flex-shrink-0",
                  isRecording 
                    ? 'text-destructive bg-destructive/10' 
                    : 'text-muted-foreground hover:text-foreground active:bg-accent'
                )}
                onClick={handleVoiceClick}
                disabled={isTranscribing || disabled}
              >
                {isTranscribing ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <Mic size={20} />
                )}
              </Button>
            )}

            {hasContent && (
              <Button
                onClick={handleSubmit}
                disabled={disabled || !hasContent}
                size="icon"
                className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90 active:scale-95 flex-shrink-0"
              >
                {disabled ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <ArrowUp size={18} />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        Matrix AI can make mistakes. Check important info.
      </p>
    </div>
  );
};
