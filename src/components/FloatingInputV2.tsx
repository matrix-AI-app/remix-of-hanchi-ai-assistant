import { useState, useRef, useEffect, KeyboardEvent, useCallback } from "react";
import { Mic, Loader2, X, ArrowUp, MicOff } from "lucide-react";
import { Button } from "./ui/button";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useMediaUpload, MediaFile } from "@/hooks/useMediaUpload";
import { MediaPreviewChips } from "./MediaPreviewChips";
import { EnhancedPlusMenu, ActiveAddons } from "./EnhancedPlusMenu";
import { AddonChips } from "./AddonChips";
import { VoiceWaveform } from "./VoiceWaveform";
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
  const [recordingDuration, setRecordingDuration] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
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

  const stopLongRecording = useCallback(async () => {
    setIsLongRecording(false);
    setRecordingDuration(0);
    if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    const text = await stopRecording();
    if (text) setInput(prev => prev + (prev ? " " : "") + text);
  }, [stopRecording]);

  const handleVoiceClick = async () => {
    if (isRecording) {
      if (isLongRecording) {
        await stopLongRecording();
      } else {
        const text = await stopRecording();
        if (text) setInput(prev => prev + (prev ? " " : "") + text);
      }
    } else {
      startRecording();
    }
  };

  const handleMicLongPressStart = useCallback(() => {
    longPressTimerRef.current = setTimeout(() => {
      setIsLongRecording(true);
      setRecordingDuration(0);
      startRecording();
      try { navigator.vibrate?.(50); } catch {}
      durationIntervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    }, 500);
  }, [startRecording]);

  const handleMicLongPressEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isLongRecording) {
      stopLongRecording();
    }
  }, [isLongRecording, stopLongRecording]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
    };
  }, []);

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

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const hasContent = input.trim() || mediaFiles.length > 0;

  // Long-press recording overlay
  if (isLongRecording) {
    return (
      <div className="w-full space-y-2">
        <div className="relative bg-destructive/5 rounded-3xl border border-destructive/20 overflow-hidden">
          <div className="flex items-center gap-4 px-5 py-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-destructive flex items-center justify-center animate-pulse">
                <Mic size={20} className="text-destructive-foreground" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-sm font-medium text-foreground">Recording</span>
                <span className="text-sm font-mono text-destructive font-semibold">{formatDuration(recordingDuration)}</span>
              </div>
              <VoiceWaveform isActive={true} />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-full text-destructive hover:bg-destructive/10 flex-shrink-0"
              onClick={stopLongRecording}
            >
              <X size={20} />
            </Button>
            <Button
              size="icon"
              className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90 flex-shrink-0"
              onClick={stopLongRecording}
            >
              <ArrowUp size={18} />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2">
      <AddonChips activeAddons={activeAddons} onRemove={handleRemoveAddon} />

      <div className={cn(
        "relative bg-secondary rounded-3xl border transition-all duration-200",
        hasContent ? "border-border shadow-sm" : "border-transparent"
      )}>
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
            {input.length > 100 && (
              <span className="absolute bottom-1 right-1 text-[10px] text-muted-foreground/50 tabular-nums">
                {input.length}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-0.5 pb-0.5">
            {!hasContent && (
              <Button variant="ghost" size="icon"
                className={cn("h-10 w-10 rounded-full flex-shrink-0 transition-all",
                  isRecording 
                    ? 'text-destructive bg-destructive/10 animate-pulse' 
                    : 'text-muted-foreground hover:text-foreground active:bg-accent'
                )}
                onClick={handleVoiceClick}
                onMouseDown={!isRecording ? handleMicLongPressStart : undefined}
                onMouseUp={handleMicLongPressEnd}
                onMouseLeave={handleMicLongPressEnd}
                onTouchStart={!isRecording ? handleMicLongPressStart : undefined}
                onTouchEnd={handleMicLongPressEnd}
                disabled={isTranscribing || disabled}>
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
                className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90 active:scale-95 flex-shrink-0 transition-transform">
                {disabled ? <Loader2 size={18} className="animate-spin" /> : <ArrowUp size={18} />}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
