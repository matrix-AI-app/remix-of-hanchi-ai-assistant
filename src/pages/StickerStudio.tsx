import { useState, useEffect } from "react";
import { ArrowLeft, Sparkles, Download, Trash2, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";

const STYLE_PRESETS = [
  { id: "emoji", label: "Emoji", prompt: "as a cute emoji sticker, flat design, bold outline" },
  { id: "chibi", label: "Chibi", prompt: "as a chibi anime character sticker, kawaii style" },
  { id: "meme", label: "Meme", prompt: "as a funny meme sticker, bold text, expressive" },
  { id: "cartoon", label: "Cartoon", prompt: "as a cartoon sticker, vibrant colors, clean lines" },
  { id: "realistic", label: "Realistic", prompt: "as a realistic sticker with white border, high quality" },
  { id: "pixel", label: "Pixel Art", prompt: "as a pixel art sticker, retro 8-bit style" },
];

interface StickerItem {
  id: string;
  prompt: string;
  image_url: string | null;
  image_base64: string | null;
  created_at: string | null;
}

export default function StickerStudio() {
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("emoji");
  const [isGenerating, setIsGenerating] = useState(false);
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => { loadStickers(); }, []);

  const loadStickers = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/auth"); return; }
      const { data } = await supabase
        .from('generated_images')
        .select('*')
        .eq('user_id', session.user.id)
        .eq('style', 'sticker')
        .order('created_at', { ascending: false });
      setStickers(data || []);
    } catch {} finally { setLoading(false); }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const style = STYLE_PRESETS.find(s => s.id === selectedStyle);
      const fullPrompt = `Create a sticker: ${prompt.trim()} ${style?.prompt || ""}. White background, no shadows, sticker-ready.`;
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await supabase.functions.invoke('generate-image', {
        body: { prompt: fullPrompt, style: 'sticker', isSticker: true }
      });

      if (response.data?.image) {
        const imageData = response.data.image.startsWith('data:') ? response.data.image : `data:image/png;base64,${response.data.image}`;
        
        await supabase.from('generated_images').insert({
          prompt: prompt.trim(),
          image_base64: imageData,
          style: 'sticker',
          user_id: session.user.id,
        });

        await loadStickers();
        setPrompt("");
        toast({ title: "Sticker created!" });
      }
    } catch (error) {
      toast({ title: "Generation failed", variant: "destructive" });
    } finally { setIsGenerating(false); }
  };

  const handleDownload = (sticker: StickerItem) => {
    const url = sticker.image_url || sticker.image_base64;
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `sticker-${Date.now()}.png`;
    link.click();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('generated_images').delete().eq('id', id);
    setStickers(prev => prev.filter(s => s.id !== id));
    toast({ title: "Sticker deleted" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-14 flex items-center gap-3 px-4 border-b border-border flex-shrink-0">
        <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="rounded-full h-10 w-10">
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-lg font-semibold text-foreground">Sticker Studio</h1>
          <p className="text-[11px] text-muted-foreground">Create WhatsApp-style stickers</p>
        </div>
      </header>

      {/* Creator Section */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="relative">
          <Input
            placeholder="Describe your sticker..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            className="h-12 text-sm rounded-2xl bg-secondary border-0 pr-12 focus-visible:ring-1"
            disabled={isGenerating}
          />
          <Button
            size="icon"
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="absolute right-1.5 top-1.5 h-9 w-9 rounded-xl bg-foreground text-background"
          >
            {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
          </Button>
        </div>

        {/* Style presets */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {STYLE_PRESETS.map(style => (
            <button
              key={style.id}
              onClick={() => setSelectedStyle(style.id)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedStyle === style.id
                  ? 'bg-foreground text-background'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {style.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sticker Grid */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-muted-foreground" />
            </div>
          ) : stickers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Sparkles size={48} className="text-muted-foreground/20 mb-4" />
              <p className="text-sm text-muted-foreground">No stickers yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Create your first sticker above!</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {stickers.map(sticker => {
                const src = sticker.image_url || sticker.image_base64;
                return (
                  <div key={sticker.id} className="relative group">
                    <div className="aspect-square rounded-2xl overflow-hidden border border-border bg-secondary">
                      {src ? (
                        <img src={src} alt={sticker.prompt} className="w-full h-full object-contain p-2" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Sparkles size={20} className="text-muted-foreground/30" />
                        </div>
                      )}
                    </div>
                    <div className="absolute bottom-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleDownload(sticker)} className="h-7 w-7 rounded-full bg-background/80 backdrop-blur flex items-center justify-center text-foreground">
                        <Download size={12} />
                      </button>
                      <button onClick={() => handleDelete(sticker.id)} className="h-7 w-7 rounded-full bg-background/80 backdrop-blur flex items-center justify-center text-destructive">
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate mt-1 px-1">{sticker.prompt}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
