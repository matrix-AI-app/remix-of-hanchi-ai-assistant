import { X, FileAudio, FileVideo, FileText, Image as ImageIcon } from "lucide-react";
import { MediaFile } from "@/hooks/useMediaUpload";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface MediaPreviewChipsProps {
  files: MediaFile[];
  onRemove: (index: number) => void;
}

const typeConfig = {
  image: { icon: ImageIcon, color: "bg-sky-500/10 text-sky-600 border-sky-500/20" },
  audio: { icon: FileAudio, color: "bg-violet-500/10 text-violet-600 border-violet-500/20" },
  video: { icon: FileVideo, color: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
  document: { icon: FileText, color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
};

export const MediaPreviewChips = ({ files, onRemove }: MediaPreviewChipsProps) => {
  if (files.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-4 pt-3 pb-1">
      <AnimatePresence>
        {files.map((file, index) => {
          const config = typeConfig[file.mediaType];
          const Icon = config.icon;

          return (
            <motion.div
              key={`${file.name}-${index}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="relative group"
            >
              {file.mediaType === 'image' && file.preview ? (
                <div className="relative">
                  <img src={file.preview} alt={file.name} className="h-16 w-16 rounded-2xl object-cover border border-border" />
                  <button onClick={() => onRemove(index)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-foreground text-background rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div className={cn("flex items-center gap-2 px-3 py-2 rounded-2xl border", config.color)}>
                  {file.mediaType === 'video' && file.preview ? (
                    <img src={file.preview} alt="" className="h-8 w-12 rounded-lg object-cover" />
                  ) : (
                    <Icon size={18} />
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium truncate max-w-[120px]">{file.name}</span>
                    <span className="text-[10px] opacity-60">{(file.size / (1024 * 1024)).toFixed(1)}MB</span>
                  </div>
                  <button onClick={() => onRemove(index)}
                    className="ml-1 hover:bg-foreground/10 rounded-full p-0.5 transition-colors">
                    <X size={14} />
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
