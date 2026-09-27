import { useState, useCallback, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { analytics } from "@/utils/analytics";
import { performanceMonitor } from "@/utils/performance";

interface Source {
  title: string;
  url?: string;
  snippet?: string;
  timestamp?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  images?: string[];
  confidence?: number;
  sources?: Source[];
  thought?: string;
  id?: string;
}

interface ChatOptions {
  model?: string;
  tone?: string;
  thinkMode?: boolean;
  searchWeb?: boolean;
  deepResearch?: boolean;
  customSystemPrompt?: string;
}

export const useChat = (
  language: string, 
  conversationId: string | null, 
  userId: string | null,
  options?: ChatOptions
) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const { toast } = useToast();
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeConversationRef = useRef(conversationId);
  const requestSequenceRef = useRef(0);
  const messagesRef = useRef<Message[]>([]);

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    if (conversationId && activeConversationRef.current === conversationId && abortControllerRef.current) return;
    activeConversationRef.current = conversationId;
    const sequence = ++requestSequenceRef.current;
    abortControllerRef.current?.abort();
    if (conversationId && userId) {
      loadMessages(conversationId, sequence);
    } else {
      setMessages([]);
    }
  }, [conversationId, userId]);

  const loadMessages = async (convId: string, sequence: number) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const loadedMessages: Message[] = data.map((msg) => ({
        id: msg.id,
        role: msg.role as "user" | "assistant",
        content: msg.content,
        images: (msg.metadata as any)?.images || [],
        confidence: (msg.metadata as any)?.confidence,
        sources: (msg.metadata as any)?.sources || [],
        thought: (msg.metadata as any)?.thought,
      }));

      if (sequence === requestSequenceRef.current) setMessages(loadedMessages);
    } catch (error) {
      console.error('Error loading messages:', error);
      toast({
        title: "Error",
        description: "Failed to load conversation",
        variant: "destructive",
      });
    }
  };

  const saveMessage = async (message: Message, convId: string) => {
    if (!userId) return;

    try {
      const metadata: any = {};
      if (message.images) metadata.images = message.images;
      if (message.confidence) metadata.confidence = message.confidence;
      if (message.sources) metadata.sources = message.sources;
      if (message.thought) metadata.thought = message.thought;

       const { error } = await supabase.from('messages').insert({
        conversation_id: convId,
        role: message.role,
        content: message.content,
        metadata: Object.keys(metadata).length > 0 ? metadata : null,
      });
       if (error) throw error;

      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', convId);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  };

  const generateTitle = async (content: string, convId: string) => {
    if (!convId) return;
    let title = content.trim();
    if (title.length > 50) title = title.substring(0, 47) + '...';
    try {
      await supabase.from('conversations').update({ title }).eq('id', convId);
    } catch (error) {
      console.error('Error updating title:', error);
    }
  };

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setIsLoading(false);
    }
  }, []);

  // Accept optional overrideConversationId to fix race condition
  const sendMessage = useCallback(
    async (content: string, images?: string[], overrideConversationId?: string, historyOverride?: Message[], optionsOverride?: ChatOptions) => {
      const activeConvId = overrideConversationId || conversationId;
       if (overrideConversationId) activeConversationRef.current = overrideConversationId;
       const sequence = requestSequenceRef.current;
       const history = historyOverride ?? messagesRef.current;
       if (isLoading) return;
      
      analytics.trackChatMessage('user', content.length);
      performanceMonitor.startTimer('chat_response');
      
      const userMessage: Message = { role: "user", content, images };
      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);
      setIsStreaming(true);

      abortControllerRef.current = new AbortController();

      try {
        if (activeConvId && userId) {
          await saveMessage(userMessage, activeConvId);
          
           if (history.length === 0) {
            await generateTitle(content, activeConvId);
          }
        }

        const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
        
        const response = await fetch(CHAT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
             messages: [...history, userMessage],
            language,
            images: images || [],
            searchWeb: optionsOverride?.searchWeb ?? options?.searchWeb ?? false,
            userMemory: "",
            model: optionsOverride?.model || options?.model || "matrix",
            tone: optionsOverride?.tone || options?.tone || "default",
            thinkMode: optionsOverride?.thinkMode ?? options?.thinkMode ?? false,
            deepResearch: optionsOverride?.deepResearch ?? options?.deepResearch ?? false,
            customSystemPrompt: optionsOverride?.customSystemPrompt || options?.customSystemPrompt || "",
            learnUserData: true,
          }),
          signal: abortControllerRef.current.signal,
        });

        if (!response.ok) {
           const failure = await response.json().catch(() => ({}));
           throw new Error(failure.error || failure.message || `AI request failed (${response.status})`);
        }

        if (!response.body) throw new Error("No response body");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
         let buffer = "";
        let assistantContent = "";
        let assistantMetadata: { confidence?: number; sources?: Source[]; thought?: string } = {};

        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          if (sequence !== requestSequenceRef.current) { await reader.cancel(); return; }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.error) throw new Error(parsed.error);
                const content = parsed.choices?.[0]?.delta?.content;
                const metadata = parsed.metadata;
                
                if (content) assistantContent += content;
                
                if (metadata) {
                  if (metadata.confidence !== undefined) assistantMetadata.confidence = metadata.confidence;
                  if (metadata.sources) assistantMetadata.sources = metadata.sources;
                  if (metadata.thought) assistantMetadata.thought = metadata.thought;
                }
                
                setMessages((prev) => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = {
                    role: "assistant",
                    content: assistantContent,
                    ...assistantMetadata,
                  };
                  return newMessages;
                });
              } catch (e) { if (e instanceof SyntaxError) continue; throw e; }
            }
          }
        }

        if (!assistantContent) throw new Error("The AI returned no answer. Please try again.");
        if (activeConvId && userId && assistantContent) {
          await saveMessage({ role: "assistant", content: assistantContent, ...assistantMetadata }, activeConvId);
        }
        
        performanceMonitor.endTimer('chat_response');
        analytics.trackChatMessage('assistant', assistantContent.length);
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
        analytics.trackError('chat_send_failed', { error: String(error) });
        console.error("Chat error:", error);
        if (sequence === requestSequenceRef.current) {
          toast({ title: "Couldn't get a response", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
          setMessages((prev) => {
            const last = prev[prev.length - 1];
            return last?.role === "assistant" && !last.content ? prev.slice(0, -1) : prev;
          });
        }
      } finally {
        if (sequence === requestSequenceRef.current) {
          setIsLoading(false);
          setIsStreaming(false);
          abortControllerRef.current = null;
        }
      }
    },
    [isLoading, language, toast, conversationId, userId, options]
  );

  const clearMessages = useCallback(() => { setMessages([]); }, []);

  const regenerateLastMessage = useCallback(async () => {
    if (messages.length < 2) return;
    const messagesWithoutLast = messages.slice(0, -1);
    setMessages(messagesWithoutLast);
    const lastUserMessage = messagesWithoutLast[messagesWithoutLast.length - 1];
    if (lastUserMessage.role !== 'user') return;
    const prior = messagesWithoutLast.slice(0, -1);
    await sendMessage(lastUserMessage.content, lastUserMessage.images, undefined, prior);
  }, [messages, sendMessage]);

  const editMessage = useCallback(async (index: number, newContent: string) => {
    if (index < 0 || index >= messages.length) return;
    if (messages[index].role !== 'user') return;
    const messagesUpToEdit = messages.slice(0, index);
    setMessages(messagesUpToEdit);
    await sendMessage(newContent, messages[index].images, undefined, messagesUpToEdit);
  }, [messages, sendMessage]);

  return { messages, isLoading, isStreaming, sendMessage, clearMessages, regenerateLastMessage, editMessage, stopGeneration };
};
