import { useState, useEffect } from "react";
import { ArrowLeft, Download, Trash2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

interface GalleryImage {
  id: string;
  prompt: string;
  image_url: string | null;
  image_base64: string | null;
  style: string | null;
  created_at: string | null;
}

export default function Gallery() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadImages();
  }, []);

  const loadImages = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/auth"); return; }

      const { data, error } = await supabase
        .from('generated_images')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setImages(data || []);
    } catch (error) {
      console.error('Error loading images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await supabase.from('generated_images').delete().eq('id', id);
      setImages(prev => prev.filter(img => img.id !== id));
      setSelectedImage(null);
      toast({ title: "Image deleted" });
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    }
  };

  const handleDownload = (image: GalleryImage) => {
    const url = image.image_url || image.image_base64;
    if (!url) return;
    if (url.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = url;
      link.download = `matrix-${Date.now()}.png`;
      link.click();
    } else {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 flex items-center gap-3 px-4 border-b border-border">
        <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="rounded-full h-10 w-10">
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Image Gallery</h1>
      </header>

      <div className="p-4">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <p className="text-muted-foreground text-sm">Loading...</p>
          </div>
        ) : images.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <ImageIcon size={48} className="text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">No images yet</p>
            <p className="text-muted-foreground/60 text-xs mt-1">Generate images in chat to see them here</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {images.map(img => {
              const src = img.image_url || img.image_base64;
              return (
                <button key={img.id} onClick={() => setSelectedImage(img)}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-border bg-secondary active:scale-[0.98] transition-transform">
                  {src ? (
                    <img src={src} alt={img.prompt} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={24} className="text-muted-foreground/30" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Image detail modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col" onClick={() => setSelectedImage(null)}>
          <div className="flex items-center justify-between p-4">
            <Button variant="ghost" size="icon" className="text-white rounded-full" onClick={() => setSelectedImage(null)}>
              <ArrowLeft size={20} />
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" className="text-white rounded-full" onClick={(e) => { e.stopPropagation(); handleDownload(selectedImage); }}>
                <Download size={20} />
              </Button>
              <Button variant="ghost" size="icon" className="text-white rounded-full hover:text-red-400" onClick={(e) => { e.stopPropagation(); handleDelete(selectedImage.id); }}>
                <Trash2 size={20} />
              </Button>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <img src={selectedImage.image_url || selectedImage.image_base64 || ''} alt={selectedImage.prompt} className="max-w-full max-h-full object-contain rounded-2xl" />
          </div>
          <div className="p-4 text-center">
            <p className="text-white/80 text-sm">{selectedImage.prompt}</p>
            <p className="text-white/40 text-xs mt-1">{selectedImage.style} • {selectedImage.created_at ? new Date(selectedImage.created_at).toLocaleDateString() : ''}</p>
          </div>
          <div className="p-4 text-center">
            <p className="text-white/80 text-sm">{selectedImage.prompt}</p>
            <p className="text-white/40 text-xs mt-1">{selectedImage.style} • {selectedImage.created_at ? new Date(selectedImage.created_at).toLocaleDateString() : ''}</p>
          </div>
        </div>
      )}
    </div>
  );
}
