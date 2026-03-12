import { useState } from "react";
import { 
  ChevronDown, ChevronRight, Copy, Check, RefreshCw, Volume2, 
  ThumbsUp, ThumbsDown, Edit3, Share2, MoreHorizontal, Download, ExternalLink, Bookmark, X
} from "lucide-react";
import { MarkdownMessage } from "./MarkdownMessage";
import { Button } from "./ui/button";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Source {
  title: string;
  url?: string;
  snippet?: string;
  timestamp?: string;
}

interface MessageBubbleV2Props {
  role: "user" | "assistant";
  content: string;
  thought?: string;
  images?: string[];
  timestamp?: string;
  confidence?: number;
  sources?: Source[];
  onRegenerate?: () => void;
  onEdit?: (newContent: string) => void;
  onSaveToCollection?: (content: string) => void;
  language?: string;
}

const formatRelativeTime = (timestamp?: string) => {
  if (!timestamp) return null;
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export const MessageBubbleV2 = ({
  role, content, thought, images, timestamp, confidence,
  sources, onRegenerate, onEdit, onSaveToCollection, language = "en",
}: MessageBubbleV2Props) => {
  const [showThought, setShowThought] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(content);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const isAI = role === "assistant";
  const { speak, isPlaying, stop } = useTextToSpeech();
  const { toast } = useToast();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    if (isPlaying) stop();
    else speak(content, language);
  };

  const handleFeedback = (type: 'up' | 'down') => {
    setFeedback(type);
    toast({ title: type === 'up' ? "Thanks for the feedback!" : "Thanks, we'll improve." });
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Matrix AI', text: content });
      } else {
        await navigator.clipboard.writeText(content);
        toast({ title: "Copied for sharing" });
      }
    } catch {}
  };

  const handleEditSubmit = () => {
    if (onEdit && editContent.trim() !== content) onEdit(editContent);
    setIsEditing(false);
  };

  const handleImageDownload = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `matrix-image-${index + 1}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Image downloaded" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };

  const relativeTime = formatRelativeTime(timestamp);

  return (
    <TooltipProvider delayDuration={300}>
      <div className={cn("flex w-full mb-6 group", isAI ? 'justify-start' : 'justify-end')}>
        <div className={cn("flex flex-col", isAI ? 'items-start max-w-[90%] md:max-w-[85%]' : 'items-end max-w-[85%] md:max-w-[75%]')}>
          
          {isAI && (
            <div className="flex gap-3 w-full">
              <div className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-medium text-background">M</span>
              </div>
              
              <div className="flex-1 min-w-0">
                {/* Left accent bar */}
                <div className="border-l-2 border-primary/30 pl-3">
                  {thought && (
                    <div className="mb-2">
                      <button onClick={() => setShowThought(!showThought)}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors active:scale-95">
                        {showThought ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                        Thought process
                      </button>
                      {showThought && (
                        <div className="mt-1.5 p-3 bg-secondary rounded-2xl text-xs text-muted-foreground">
                          <pre className="whitespace-pre-wrap font-mono">{thought}</pre>
                        </div>
                      )}
                    </div>
                  )}

                  {images && images.length > 0 && (
                    <div className="mb-3 grid gap-2">
                      {images.map((img, i) => {
                        const imgSrc = img.startsWith('data:') || img.startsWith('http') ? img : `data:image/jpeg;base64,${img}`;
                        return (
                          <div key={i} className="relative group/img">
                            <img src={imgSrc} alt="Image" className="rounded-2xl max-h-64 object-cover cursor-pointer transition-transform hover:scale-[1.01]" onClick={() => setSelectedImage(imgSrc)} />
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity">
                              <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full bg-foreground/60 text-background active:scale-95" onClick={(e) => { e.stopPropagation(); handleImageDownload(imgSrc, i); }}>
                                <Download size={14} />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-[15px] leading-relaxed text-foreground">
                    <MarkdownMessage content={content} />
                  </div>
                </div>

                {/* Timestamp */}
                {relativeTime && (
                  <p className="text-[10px] text-muted-foreground/50 mt-1.5 pl-3">{relativeTime}</p>
                )}

                <div className="flex items-center gap-0.5 mt-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <Tooltip><TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground active:bg-accent" onClick={handleCopy}>
                      {copied ? <Check size={16} /> : <Copy size={16} />}
                    </Button>
                  </TooltipTrigger><TooltipContent>Copy</TooltipContent></Tooltip>

                  <Tooltip><TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground active:bg-accent" onClick={handleSpeak}>
                      <Volume2 size={16} className={isPlaying ? 'text-foreground' : ''} />
                    </Button>
                  </TooltipTrigger><TooltipContent>{isPlaying ? "Stop" : "Read aloud"}</TooltipContent></Tooltip>

                  <Tooltip><TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-full active:bg-accent", feedback === 'up' ? 'text-foreground' : 'text-muted-foreground')} onClick={() => handleFeedback('up')}>
                      <ThumbsUp size={16} />
                    </Button>
                  </TooltipTrigger><TooltipContent>Good response</TooltipContent></Tooltip>

                  <Tooltip><TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-full active:bg-accent", feedback === 'down' ? 'text-foreground' : 'text-muted-foreground')} onClick={() => handleFeedback('down')}>
                      <ThumbsDown size={16} />
                    </Button>
                  </TooltipTrigger><TooltipContent>Bad response</TooltipContent></Tooltip>

                  {onRegenerate && (
                    <Tooltip><TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground active:bg-accent" onClick={onRegenerate}>
                        <RefreshCw size={16} />
                      </Button>
                    </TooltipTrigger><TooltipContent>Regenerate</TooltipContent></Tooltip>
                  )}

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent">
                        <MoreHorizontal size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48 rounded-2xl">
                      <DropdownMenuItem onClick={handleShare} className="rounded-xl"><Share2 size={14} className="mr-2" /> Share</DropdownMenuItem>
                      <DropdownMenuItem onClick={handleCopy} className="rounded-xl"><Copy size={14} className="mr-2" /> Copy all</DropdownMenuItem>
                      {onSaveToCollection && (
                        <DropdownMenuItem onClick={() => onSaveToCollection(content)} className="rounded-xl"><Bookmark size={14} className="mr-2" /> Save to Collection</DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {sources && sources.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {sources.slice(0, 4).map((source, i) => (
                      <a key={i} href={source.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary hover:bg-accent rounded-full text-muted-foreground hover:text-foreground transition-colors active:scale-95">
                        <ExternalLink size={10} />
                        {source.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {!isAI && (
            <div>
              {images && images.length > 0 && (
                <div className="mb-2 flex justify-end">
                  {images.map((img, i) => {
                    const imgSrc = img.startsWith('data:') || img.startsWith('http') ? img : `data:image/jpeg;base64,${img}`;
                    return <img key={i} src={imgSrc} alt="Image" className="rounded-2xl max-h-48 object-cover" />;
                  })}
                </div>
              )}
              
              {isEditing ? (
                <div className="bg-secondary rounded-2xl p-4 space-y-3">
                  <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)}
                    className="w-full bg-transparent border-0 resize-none focus:outline-none min-h-[60px] text-foreground text-[15px]"
                    style={{ fontFamily: "'Roboto', system-ui, sans-serif" }}
                    autoFocus />
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)} className="text-xs h-8 rounded-full px-4">Cancel</Button>
                    <Button size="sm" onClick={handleEditSubmit} className="text-xs h-8 rounded-full px-4">Save</Button>
                  </div>
                </div>
              ) : (
                <div className="bg-secondary rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed text-foreground">
                  <p className="whitespace-pre-wrap">{content}</p>
                </div>
              )}

              {relativeTime && (
                <p className="text-[10px] text-muted-foreground/50 mt-1 text-right">{relativeTime}</p>
              )}
              
              <div className="flex items-center gap-0.5 mt-1 justify-end md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                {onEdit && (
                  <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground active:bg-accent" onClick={() => setIsEditing(true)}>
                    <Edit3 size={14} />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground active:bg-accent" onClick={handleCopy}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Image lightbox */}
        {selectedImage && (
          <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setSelectedImage(null)}>
            <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-10 w-10 rounded-full text-foreground bg-secondary z-10" onClick={() => setSelectedImage(null)}>
              <X size={20} />
            </Button>
            <img src={selectedImage} alt="Preview" className="max-w-full max-h-[90vh] object-contain rounded-2xl animate-scale-in" />
          </div>
        )}
      </div>
    </TooltipProvider>
  );
};
