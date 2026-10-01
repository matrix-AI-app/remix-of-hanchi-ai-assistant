import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useMediaProcessing = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const processMedia = async (
    type: 'transcribe' | 'ocr' | 'image-analyze' | 'video-analyze' | 'document-extract' | 'summarize' | 'auto-tag' | 'smart-search',
    data: string | { query: string; messages: string },
    mimeType?: string,
    fileName?: string
  ) => {
    setIsProcessing(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('process-media', {
        body: { type, data, mimeType, fileName },
      });

      if (error) {
        if (error.message?.includes('Rate limit')) {
          throw new Error('Too many requests. Please wait a moment.');
        }
        if (error.message?.includes('Credits')) {
          throw new Error('Service temporarily unavailable.');
        }
        throw error;
      }

      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Processing failed';
      toast({ title: "Processing Error", description: msg, variant: "destructive" });
      return null;
    } finally {
      setIsProcessing(false);
    }
  };

  const transcribeAudio = (base64: string, mimeType?: string, fileName?: string) =>
    processMedia('transcribe', base64, mimeType, fileName);

  const ocrImage = (base64: string, mimeType?: string) =>
    processMedia('ocr', base64, mimeType);

  const analyzeImage = (base64: string, mimeType?: string) =>
    processMedia('image-analyze', base64, mimeType);

  const analyzeVideo = (frameBase64: string, mimeType?: string) =>
    processMedia('video-analyze', frameBase64, mimeType);

  const extractDocument = (base64: string, mimeType?: string, fileName?: string) =>
    processMedia('document-extract', base64, mimeType, fileName);

  const summarizeConversation = (conversationText: string) =>
    processMedia('summarize', conversationText);

  const autoTagConversation = (conversationText: string) =>
    processMedia('auto-tag', conversationText);

  const smartSearch = (query: string, messagesText: string) =>
    processMedia('smart-search', { query, messages: messagesText } as any);

  return {
    isProcessing,
    transcribeAudio,
    ocrImage,
    analyzeImage,
    analyzeVideo,
    extractDocument,
    summarizeConversation,
    autoTagConversation,
    smartSearch,
  };
};
