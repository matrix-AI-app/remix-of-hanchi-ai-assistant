import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export interface MediaFile {
  name: string;
  type: string;
  size: number;
  base64: string;
  preview?: string;
  mediaType: 'image' | 'audio' | 'video' | 'document';
}

const MEDIA_TYPES: Record<string, 'image' | 'audio' | 'video' | 'document'> = {};

const getMediaType = (mimeType: string): MediaFile['mediaType'] => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/') || mimeType === 'application/ogg') return 'audio';
  if (mimeType.startsWith('video/')) return 'video';
  return 'document';
};

const ACCEPTED_TYPES = [
  // Images
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp',
  // Audio
  'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/opus', 'audio/webm',
  'audio/aac', 'audio/flac', 'audio/m4a', 'audio/x-m4a', 'audio/mp4', 'application/ogg',
  // Video
  'video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/quicktime', 'video/x-matroska',
  'video/x-msvideo', 'video/3gpp', 'video/x-flv', 'video/mpeg',
  // Documents
  'application/pdf', 'text/plain', 'application/json',
];

const ACCEPT_STRING = 'image/*,audio/*,video/*,.pdf,.txt,.json,.opus,.ogg,.mp3,.wav,.m4a,.mp4,.webm,.avi,.mov,.mkv,.flv,.3gp,.flac,.aac';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB for media

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
  });
};

export const useMediaUpload = () => {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const uploadMedia = async (file: File): Promise<MediaFile | null> => {
    if (file.size > MAX_FILE_SIZE) {
      toast({
        title: "File too large",
        description: `Max size is ${MAX_FILE_SIZE / (1024 * 1024)}MB. Your file is ${(file.size / (1024 * 1024)).toFixed(1)}MB.`,
        variant: "destructive",
      });
      return null;
    }

    setIsProcessing(true);
    try {
      const base64 = await fileToBase64(file);
      const mediaType = getMediaType(file.type);
      
      let preview: string | undefined;
      if (mediaType === 'image') {
        preview = URL.createObjectURL(file);
      } else if (mediaType === 'video') {
        preview = await extractVideoThumbnail(file);
      }

      const mediaFile: MediaFile = {
        name: file.name,
        type: file.type,
        size: file.size,
        base64,
        preview,
        mediaType,
      };

      setMediaFiles(prev => [...prev, mediaFile]);

      const icons: Record<string, string> = { image: '🖼️', audio: '🎵', video: '🎬', document: '📄' };
      toast({
        title: `${icons[mediaType]} ${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)} attached`,
        description: file.name,
      });

      return mediaFile;
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to process file",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  const removeMedia = (index: number) => {
    setMediaFiles(prev => {
      const file = prev[index];
      if (file?.preview) URL.revokeObjectURL(file.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const clearMedia = () => {
    mediaFiles.forEach(f => { if (f.preview) URL.revokeObjectURL(f.preview); });
    setMediaFiles([]);
  };

  return { mediaFiles, isProcessing, uploadMedia, removeMedia, clearMedia, ACCEPT_STRING };
};

const extractVideoThumbnail = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    
    const url = URL.createObjectURL(file);
    video.src = url;
    
    video.onloadeddata = () => {
      video.currentTime = 1;
    };
    
    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const thumbnail = canvas.toDataURL('image/jpeg', 0.6);
      URL.revokeObjectURL(url);
      resolve(thumbnail);
    };
    
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    
    // Timeout fallback
    setTimeout(() => resolve(''), 5000);
  });
};
