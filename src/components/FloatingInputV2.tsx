import { useState, useRef, useEffect, KeyboardEvent, useCallback } from "react";
import { Mic, Loader2, X, ArrowUp, MicOff, Plus, Video, ImagePlus, Globe2, Brain, Clapperboard, BookOpen } from "lucide-react";
import { Button } from "./ui/button";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useMediaUpload, MediaFile } from "@/hooks/useMediaUpload";
import { MediaPreviewChips } from "./MediaPreviewChips";
import { ActiveAddons } from "./EnhancedPlusMenu";
import { VoiceWaveform } from "./VoiceWaveform";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "./ui/sheet";
import { Camera, Image as ImageIcon, FileText, Music } from "lucide-react";

export type ComposerMode = 'chat' | 'image' | 'video';

interface FloatingInputV2Props {
  onSend: (message: string, images?: string[], addons?: ActiveAddons, mediaFiles?: MediaFile[]) => void;
  disabled?: boolean;
  language?: string;
  placeholder?: string;
  onPromptLibrary?: () => void;
  onVideoCreate?: (prompt: string) => void;
}

export const FloatingInputV2 = ({ 
  onSend, disabled, language = "en", placeholder = "Message Matrix AI...", onPromptLibrary, onVideoCreate,
}: FloatingInputV2Props) => {
  const [input, setInput] = useState("");
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const [isLongRecording, setIsLongRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [mode, setMode] = useState<ComposerMode>('chat');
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
    if (mode === 'video') {
      if (!input.trim()) return;
      onVideoCreate?.(input.trim());
      setInput('');
      return;
    }
    const imageFiles = mediaFiles.filter(f => f.mediaType === 'image');
    const images = imageFiles.map(f => f.base64);
    const nonImageFiles = mediaFiles.filter(f => f.mediaType !== 'image');
    onSend(
      (mode === 'image' ? `/image ${input.trim()}` : input.trim()) || (mediaFiles.length > 0 ? `Process these ${mediaFiles.length} file(s)` : ""),
      images.length > 0 ? images : undefined,
      activeAddons,
      nonImageFiles.length > 0 ? nonImageFiles : undefined
    );
    setInput("");
    clearMedia();
    if (textareaRef.current) textareaRef.current.style.height = "40px";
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

  const handleFileClick = (type?: 'image' | 'audio' | 'all') => {
    setShowPlusMenu(false);
    // Small delay to let sheet close before opening file picker
    setTimeout(() => {
      if (!fileInputRef.current) return;
      switch (type) {
        case 'image': fileInputRef.current.accept = 'image/*'; break;
        case 'audio': fileInputRef.current.accept = 'audio/*,.opus,.ogg,.mp3,.wav,.m4a,.flac,.aac'; break;
        default: fileInputRef.current.accept = ACCEPT_STRING; break;
      }
      fileInputRef.current.click();
    }, 150);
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
      textareaRef.current.style.height = "40px";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 140) + "px";
    }
  };

  const handleToggleAddon = (addon: keyof ActiveAddons) => {
    const newValue = !activeAddons[addon];
    setActiveAddons(prev => ({ ...prev, [addon]: newValue }));
    setShowPlusMenu(false);
    const addonNames: Record<keyof ActiveAddons, string> = {
      search: "Web Search", thinking: "Thinking Mode", jailbreak: "Unrestricted Mode",
      deepResearch: "Deep Research", study: "Study Mode",
    };
    toast({ title: newValue ? `${addonNames[addon]} enabled` : `${addonNames[addon]} disabled` });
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

  const quickAttach = [
    { icon: <Camera size={20} />, label: "Camera", onClick: () => handleFileClick('image') },
    { icon: <ImageIcon size={20} />, label: "Photos", onClick: () => handleFileClick('image') },
    { icon: <Music size={20} />, label: "Audio", onClick: () => handleFileClick('audio') },
    { icon: <Video size={20} />, label: "Video", onClick: () => handleFileClick('all') },
    { icon: <FileText size={20} />, label: "Files", onClick: () => handleFileClick('all') },
  ];

  const addons = [
    { id: "search" as keyof ActiveAddons, icon: <Globe2 size={18} />, label: "Web Search", desc: "Search the internet" },
    { id: "thinking" as keyof ActiveAddons, icon: <Brain size={18} />, label: "Think Deeper", desc: "Extended reasoning" },
    { id: "deepResearch" as keyof ActiveAddons, icon: <Brain size={18} />, label: "Deep Research", desc: "Comprehensive analysis" },
    { id: "study" as keyof ActiveAddons, icon: <BookOpen size={18} />, label: "Study Mode", desc: "Learn with quizzes" },
  ];

  const activeLabel = [mode === 'image' ? 'Image' : '', ...Object.entries(activeAddons).filter(([key, enabled]) => key !== 'jailbreak' && enabled).map(([key]) => key === 'search' ? 'Search' : key === 'deepResearch' ? 'Research' : key === 'thinking' ? 'Think' : 'Study')].filter(Boolean).join(' · ');

  if (isLongRecording) {
    return (
      <div className="w-full">
        <div className="relative bg-destructive/5 rounded-2xl border border-destructive/20">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-9 h-9 rounded-full bg-destructive flex items-center justify-center animate-pulse">
              <Mic size={18} className="text-destructive-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-foreground">Recording</span>
                <span className="text-sm font-mono text-destructive">{formatDuration(recordingDuration)}</span>
              </div>
              <VoiceWaveform isActive={true} />
            </div>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-destructive" onClick={stopLongRecording}>
              <X size={18} />
            </Button>
            <Button size="icon" className="h-9 w-9 rounded-full bg-foreground text-background" onClick={stopLongRecording}>
              <ArrowUp size={16} />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className={cn(
        "relative bg-card/80 backdrop-blur-xl rounded-[1.5rem] border shadow-lg transition-all duration-300 focus-within:border-primary/50 focus-within:shadow-glow",
        hasContent ? "border-border" : "border-border/60"
      )}>
        <MediaPreviewChips files={mediaFiles} onRemove={removeMedia} />
        <div className="flex items-end gap-2 px-2 py-2">
          <Button variant="ghost" size="icon"
            aria-label="Open tools and attachments" title="Tools and attachments"
              className="h-11 w-11 rounded-2xl border border-border bg-background/60 text-foreground hover:text-primary active:scale-95 flex-shrink-0"
            onClick={() => setShowPlusMenu(true)}
            disabled={disabled}>
            <Plus size={18} />
          </Button>

          <input 
            type="file" ref={fileInputRef} onChange={handleFileChange} accept={ACCEPT_STRING} className="hidden" multiple 
          />

          <div className="flex-1 min-w-0 relative flex items-center">
            <textarea ref={textareaRef} value={input}
              onChange={(e) => { setInput(e.target.value); adjustTextareaHeight(); }}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={isTranscribing ? "Transcribing..." : isRecording ? "Listening..." : mode === 'image' ? "Describe an image..." : mode === 'video' ? "Describe a short clip..." : placeholder}
              disabled={disabled}
              aria-label="Message Matrix AI"
               className="block w-full min-h-12 bg-transparent border-none focus:ring-0 focus:outline-none resize-none py-3 px-1 text-foreground placeholder:text-muted-foreground text-base leading-6 max-h-[140px] scrollbar-thin"
              rows={1} />
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {!hasContent && (
              <Button variant="ghost" size="icon"
                aria-label={isRecording ? 'Stop recording' : 'Record voice'}
                className={cn("h-11 w-11 rounded-2xl flex-shrink-0 transition-colors",
                  isRecording ? 'text-destructive bg-destructive/10' : 'text-muted-foreground hover:text-foreground'
                )}
                onClick={handleVoiceClick}
                onMouseDown={!isRecording ? handleMicLongPressStart : undefined}
                onMouseUp={handleMicLongPressEnd}
                onMouseLeave={handleMicLongPressEnd}
                onTouchStart={!isRecording ? handleMicLongPressStart : undefined}
                onTouchEnd={handleMicLongPressEnd}
                disabled={isTranscribing || disabled}>
                {isTranscribing ? <Loader2 size={18} className="animate-spin" /> : isRecording ? <MicOff size={18} /> : <Mic size={18} />}
              </Button>
            )}
            {hasContent && (
              <Button onClick={handleSubmit} disabled={disabled} size="icon"
                  aria-label="Send message" className="h-11 w-11 rounded-2xl bg-gradient-primary text-primary-foreground hover:opacity-90 active:scale-95 flex-shrink-0 shadow-glow">
                {disabled ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} />}
              </Button>
            )}
          </div>
        </div>
        {activeLabel && <div className="px-3 pb-2 flex items-center gap-2"><span className="text-[11px] font-medium text-primary bg-primary/10 rounded-sm px-2 py-1">{activeLabel}</span><Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" aria-label="Clear active tools" onClick={() => { setMode('chat'); setActiveAddons({}); }}><X size={13} /></Button></div>}
      </div>

      {/* Plus Menu Sheet */}
      <Sheet open={showPlusMenu} onOpenChange={setShowPlusMenu}>
        <SheetContent side="bottom" className="rounded-t-[2rem] glass-surface px-0 pb-8 pt-2 max-h-[75dvh] overflow-y-auto">
          <div className="flex justify-center mb-3">
            <div className="w-8 h-1 bg-muted-foreground/20 rounded-full" />
          </div>

          <div className="px-4 pb-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Attach</p>
            <div className="flex gap-3">
              {quickAttach.map((item, i) => (
                <Button key={i} variant="ghost" onClick={item.onClick}
                  className="flex flex-col h-auto items-center gap-1.5 p-3 rounded-xl hover:bg-accent active:scale-95 transition-all min-w-[60px]">
                  <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                    {item.icon}
                  </div>
                  <span className="text-[11px] text-muted-foreground">{item.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <div className="border-t border-border mx-4" />

           <div className="px-4 pt-3 border-b border-border pb-3">
             <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Create</p>
             <div className="grid grid-cols-2 gap-2">
               <Button variant={mode === 'image' ? 'secondary' : 'outline'} onClick={() => { setMode(mode === 'image' ? 'chat' : 'image'); setShowPlusMenu(false); }} className="justify-start gap-2"><ImagePlus size={17} /> Image creator</Button>
               <Button variant="outline" onClick={() => { setShowPlusMenu(false); onVideoCreate?.(input.trim()); }} className="justify-start gap-2"><Clapperboard size={17} /> Video studio</Button>
             </div>
           </div>
           <div className="px-4 pt-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Add-ons</p>
            <div className="space-y-0.5">
              {addons.map((item) => {
                const isActive = activeAddons[item.id];
                return (
                  <Button key={item.id} variant="ghost" onClick={() => handleToggleAddon(item.id)}
                    className={cn(
                       "w-full h-auto flex items-center justify-start gap-3 px-3 py-2.5 rounded-xl transition-colors text-left",
                      isActive ? "bg-primary/5" : "hover:bg-accent active:bg-accent/80"
                    )}>
                    <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground", isActive && "text-primary bg-primary/10")}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-foreground">{item.label}</span>
                      <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                    </div>
                    <div className={cn(
                      "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                      isActive ? "bg-primary border-primary" : "border-muted-foreground/30"
                    )}>
                      {isActive && <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full" />}
                    </div>
                  </Button>
                );
              })}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};
