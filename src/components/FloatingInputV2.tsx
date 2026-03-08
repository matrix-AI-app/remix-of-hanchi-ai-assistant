import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Mic, Loader2, X, ArrowUp, Plus, MicOff } from "lucide-react";
import { Button } from "./ui/button";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useMediaUpload, MediaFile } from "@/hooks/useMediaUpload";
import { MediaPreviewChips } from "./MediaPreviewChips";
import { EnhancedPlusMenu, ActiveAddons } from "./EnhancedPlusMenu";
import { AddonChips } from "./AddonChips";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface FloatingInputV2Props {
  onSend: (message: string, images?: string[], addons?: ActiveAddons, mediaFiles?: MediaFile[]) => void;
  disabled?: boolean;
  language?: string;
  placeholder?: string;
  onPromptLibrary?: () => void;
}

export const FloatingInputV2 = ({ 
  onSend, disabled, language = "en", placeholder = "Message Matrix AI...", onPromptLibrary,
}: FloatingInputV2Props) => {
  const [input, setInput] = useState("");
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const [isLongRecording, setIsLongRecording] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onPromptLibrary?.();
      }
      if (e.key === '/' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [onPromptLibrary]);
  
  const { isRecording, isTranscribing, startRecording, stopRecording } = useVoiceRecording(language);
  const { mediaFiles, isProcessing: isMediaProcessing, uploadMedia, removeMedia, clearMedia, ACCEPT_STRING } = useMediaUpload();

  const handleSubmit = () => {
    if (!input.trim() && mediaFiles.length === 0) return;
    
    const imageFiles = mediaFiles.filter(f => f.mediaType === 'image');
    const images = imageFiles.map(f => f.base64);
    const nonImageFiles = mediaFiles.filter(f => f.mediaType !== 'image');
    
    onSend(
      input.trim() || (mediaFiles.length > 0 ? `Process these ${mediaFiles.length} file(s)` : ""),
      images.length > 0 ? images : undefined,
      activeAddons,
      nonImageFiles.length > 0 ? nonImageFiles : undefined
    );
    setInput("");
    clearMedia();
    if (textareaRef.current) textareaRef.current.style.height = "44px";
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleVoiceClick = async () => {
    if (isRecording) {
      setIsLongRecording(false);
      const text = await stopRecording();
      if (text) setInput(prev => prev + (prev ? " " : "") + text);
    } else {
      startRecording();
    }
  };

  const handleFileClick = (type?: 'image' | 'audio' | 'video' | 'all') => {
    if (!fileInputRef.current) return;
    switch (type) {
      case 'image': fileInputRef.current.accept = 'image/*'; break;
      case 'audio': fileInputRef.current.accept = 'audio/*,.opus,.ogg,.mp3,.wav,.m4a,.flac,.aac'; break;
      case 'video': fileInputRef.current.accept = 'video/*,.mp4,.webm,.avi,.mov,.mkv,.flv,.3gp'; break;
      default: fileInputRef.current.accept = ACCEPT_STRING; break;
    }
    fileInputRef.current.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      await uploadMedia(file);
    }
    e.target.value = '';
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
          await uploadMedia(file);
          toast({ title: "Image pasted" });
        }
        return;
      }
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
      search: "Web Search", thinking: "Thinking Mode", jailbreak: "Unrestricted Mode",
      deepResearch: "Deep Research", study: "Study Mode",
    };
    toast({ title: enabled ? `${addonNames[addon]} enabled` : `${addonNames[addon]} disabled` });
  };

  const handleRemoveAddon = (addon: keyof ActiveAddons) => {
    setActiveAddons(prev => ({ ...prev, [addon]: false }));
  };

  const hasContent = input.trim() || mediaFiles.length > 0;

  return (
    <div className="w-full space-y-2">
      <AddonChips activeAddons={activeAddons} onRemove={handleRemoveAddon} />

      <div className={cn(
        "relative bg-secondary rounded-3xl border transition-colors duration-150",
        hasContent ? "border-border" : "border-transparent"
      )}>
        {/* Media file previews */}
        <MediaPreviewChips files={mediaFiles} onRemove={removeMedia} />

        <div className="flex items-end gap-1 px-2 py-1.5">
          <EnhancedPlusMenu 
            disabled={disabled} 
            activeAddons={activeAddons} 
            onToggleAddon={handleToggleAddon}
            onImageUpload={() => handleFileClick('image')}
            onFileUpload={() => handleFileClick('all')}
            onAudioUpload={() => handleFileClick('audio')}
            onVideoUpload={() => handleFileClick('video')}
          />

          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept={ACCEPT_STRING} 
            className="hidden" 
            multiple 
          />

          <div className="flex-1 relative">
            <textarea ref={textareaRef} value={input}
              onChange={(e) => { setInput(e.target.value); adjustTextareaHeight(); }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={isTranscribing ? "Transcribing..." : isRecording ? "Listening... tap mic to stop" : placeholder}
              disabled={disabled}
              className="w-full bg-transparent border-none focus:ring-0 focus:outline-none resize-none py-2.5 px-1 text-foreground placeholder-muted-foreground text-[15px] leading-relaxed max-h-[160px] scrollbar-thin"
              rows={1} style={{ minHeight: '44px', fontFamily: "'Roboto', system-ui, sans-serif" }} />
          </div>
          
          <div className="flex items-center gap-0.5 pb-0.5">
            {/* Voice / Mic button - always visible */}
            {!hasContent && (
              <Button variant="ghost" size="icon"
                className={cn("h-10 w-10 rounded-full flex-shrink-0 transition-all",
                  isRecording 
                    ? 'text-destructive bg-destructive/10 animate-pulse' 
                    : 'text-muted-foreground hover:text-foreground active:bg-accent'
                )}
                onClick={handleVoiceClick} disabled={isTranscribing || disabled}>
                {isTranscribing ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : isRecording ? (
                  <MicOff size={20} />
                ) : (
                  <Mic size={20} />
                )}
              </Button>
            )}
            {hasContent && (
              <Button onClick={handleSubmit} disabled={disabled || (!hasContent && !isMediaProcessing)} size="icon"
                className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90 active:scale-95 flex-shrink-0">
                {disabled ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={18} />}
              </Button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">Matrix AI can make mistakes. Check important info.</p>
    </div>
  );
};
