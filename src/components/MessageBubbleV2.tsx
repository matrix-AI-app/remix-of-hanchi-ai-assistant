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
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { DocumentArtifact, isDocumentLike } from "./DocumentArtifact";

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
    toast({ title: "Copied" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    if (isPlaying) stop();
    else speak(content, language);
  };

  const handleFeedback = (type: 'up' | 'down') => {
    setFeedback(type);
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Matrix AI', text: content });
      } else {
        await navigator.clipboard.writeText(content);
        toast({ title: "Copied" });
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
      toast({ title: "Downloaded" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };

  return (
    <>
      <div className={cn("flex w-full mb-5 group", isAI ? 'justify-start' : 'justify-end')}>
        <div className={cn("flex flex-col", isAI ? 'items-start max-w-[90%] md:max-w-[80%]' : 'items-end max-w-[85%] md:max-w-[70%]')}>
          
          {isAI && (
            <div className="flex gap-2.5 w-full">
              <div className="w-7 h-7 rounded-full bg-foreground flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-[11px] font-medium text-background">M</span>
              </div>
              
              <div className="flex-1 min-w-0">
                {thought && (
                  <div className="mb-2">
                    <button onClick={() => setShowThought(!showThought)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      {showThought ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      Thought process
                    </button>
                    {showThought && (
                      <div className="mt-1 p-2.5 bg-muted rounded-xl text-xs text-muted-foreground">
                        <pre className="whitespace-pre-wrap font-mono">{thought}</pre>
                      </div>
                    )}
                  </div>
                )}

                {images && images.length > 0 && (
                  <div className="mb-2 grid gap-2">
                    {images.map((img, i) => {
                      const imgSrc = img.startsWith('data:') || img.startsWith('http') ? img : `data:image/jpeg;base64,${img}`;
                      return (
                        <div key={i} className="relative group/img">
                          <img src={imgSrc} alt="Image" className="rounded-xl max-h-60 object-cover cursor-pointer" onClick={() => setSelectedImage(imgSrc)} />
                          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover/img:opacity-100 transition-opacity">
                            <Button size="icon" variant="secondary" className="h-7 w-7 rounded-full bg-foreground/60 text-background active:scale-95" onClick={(e) => { e.stopPropagation(); handleImageDownload(imgSrc, i); }}>
                              <Download size={12} />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="text-[1rem] leading-7 text-foreground">
                  {isDocumentLike(content) ? <DocumentArtifact content={content} /> : <MarkdownMessage content={content} />}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 mt-1.5 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground" onClick={handleCopy}>
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground" onClick={handleSpeak}>
                    <Volume2 size={14} className={isPlaying ? 'text-foreground' : ''} />
                  </Button>
                  <Button variant="ghost" size="icon" className={cn("h-7 w-7 rounded-full", feedback === 'up' ? 'text-foreground' : 'text-muted-foreground')} onClick={() => handleFeedback('up')}>
                    <ThumbsUp size={14} />
                  </Button>
                  <Button variant="ghost" size="icon" className={cn("h-7 w-7 rounded-full", feedback === 'down' ? 'text-foreground' : 'text-muted-foreground')} onClick={() => handleFeedback('down')}>
                    <ThumbsDown size={14} />
                  </Button>
                  {onRegenerate && (
                    <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground" onClick={onRegenerate}>
                      <RefreshCw size={14} />
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground">
                        <MoreHorizontal size={14} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-40 rounded-xl">
                      <DropdownMenuItem onClick={handleShare} className="rounded-lg text-xs"><Share2 size={12} className="mr-2" /> Share</DropdownMenuItem>
                      <DropdownMenuItem onClick={handleCopy} className="rounded-lg text-xs"><Copy size={12} className="mr-2" /> Copy all</DropdownMenuItem>
                      {onSaveToCollection && (
                        <DropdownMenuItem onClick={() => onSaveToCollection(content)} className="rounded-lg text-xs"><Bookmark size={12} className="mr-2" /> Save</DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {sources && sources.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sources.slice(0, 4).map((source, i) => (
                      <a key={i} href={source.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[11px] px-2.5 py-1 bg-muted hover:bg-accent rounded-full text-muted-foreground hover:text-foreground transition-colors active:scale-95">
                        <ExternalLink size={9} />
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
                    return <img key={i} src={imgSrc} alt="Image" className="rounded-xl max-h-44 object-cover" />;
                  })}
                </div>
              )}
              
              {isEditing ? (
                <div className="bg-muted rounded-xl p-3 space-y-2">
                  <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)}
                    className="w-full bg-transparent border-0 resize-none focus:outline-none min-h-[50px] text-foreground text-[15px]"
                    autoFocus />
                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setIsEditing(false)} className="text-xs h-7 rounded-full px-3">Cancel</Button>
                    <Button size="sm" onClick={handleEditSubmit} className="text-xs h-7 rounded-full px-3">Save</Button>
                  </div>
                </div>
              ) : (
                <div className="bg-muted rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed text-foreground">
                  <p className="whitespace-pre-wrap text-[1rem] leading-7">{content}</p>
                </div>
              )}
              
              <div className="flex items-center gap-0.5 mt-1 justify-end md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                {onEdit && (
                  <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-muted-foreground hover:text-foreground" onClick={() => setIsEditing(true)}>
                    <Edit3 size={12} />
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full text-muted-foreground hover:text-foreground" onClick={handleCopy}>
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image lightbox */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedImage(null)}>
          <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-9 w-9 rounded-full text-foreground bg-muted z-10" onClick={() => setSelectedImage(null)}>
            <X size={18} />
          </Button>
          <img src={selectedImage} alt="Preview" className="max-w-full max-h-[85vh] object-contain rounded-xl" />
        </div>
      )}
    </>
  );
};
