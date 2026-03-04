import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import { useConversationHistory } from "@/hooks/useConversationHistory";
import { useUserMemory } from "@/hooks/useUserMemory";
import { useImageGeneration, detectImageCommand } from "@/hooks/useImageGeneration";
import { MessageBubbleV2 } from "@/components/MessageBubbleV2";
import { FloatingInputV2 } from "@/components/FloatingInputV2";
import { ActiveAddons } from "@/components/EnhancedPlusMenu";
import { AppSidebar } from "@/components/AppSidebar";
import { ThinkingIndicatorV2 } from "@/components/ThinkingIndicatorV2";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { SmartReplySuggestions } from "@/components/SmartReplySuggestions";
import { AIModelSelector } from "@/components/AIModelSelector";
import { VoiceModePanel } from "@/components/VoiceModePanel";
import { CanvasMode } from "@/components/CanvasMode";
import { Menu, ImagePlus, Lightbulb, FileText, Code, Square, Columns, Plus, Download, Trash2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { User } from "@supabase/supabase-js";
import { analytics } from "@/utils/analytics";
import { useToast } from "@/hooks/use-toast";

interface CustomGPT {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  emoji: string;
}

interface GeneratedImageInChat {
  url: string;
  prompt: string;
}

export default function Index() {
  const [language, setLanguage] = useState("en");
  const [selectedModel, setSelectedModel] = useState('gemini-flash');
  const [selectedTone, setSelectedTone] = useState('default');
  const [user, setUser] = useState<User | null>(null);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [activeCustomGPT, setActiveCustomGPT] = useState<CustomGPT | null>(null);
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const [showVoiceMode, setShowVoiceMode] = useState(false);
  const [canvasState, setCanvasState] = useState<{ open: boolean; content: string; type: "code" | "document" } | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageInChat[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { isGenerating: isGeneratingImage, generateImage } = useImageGeneration();

  const { conversations, isLoading: loadingHistory, createConversation, deleteConversation } = 
    useConversationHistory(user?.id || null);
  
  const chatOptions = {
    model: selectedModel,
    tone: selectedTone,
    thinkMode: activeAddons.thinking || false,
    searchWeb: activeAddons.search || false,
    deepResearch: activeAddons.deepResearch || false,
    customSystemPrompt: activeCustomGPT?.systemPrompt || "",
  };
  
  const { messages, isLoading, isStreaming, sendMessage, regenerateLastMessage, editMessage, stopGeneration } = 
    useChat(language, currentConversationId, user?.id || null, chatOptions);
  const { getMemoryContext, addMemory } = useUserMemory(user?.id || null);

  useEffect(() => {
    const saved = sessionStorage.getItem('matrix_active_custom_gpt');
    if (saved) {
      try {
        setActiveCustomGPT(JSON.parse(saved));
        sessionStorage.removeItem('matrix_active_custom_gpt');
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser(session.user);
          analytics.setUserId(session.user.id);
          analytics.trackPageView('chat');
        } else {
          navigate("/auth");
          return;
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        navigate("/auth");
        return;
      }
      setIsInitialized(true);
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        navigate("/auth");
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, generatedImages]);

  useEffect(() => {
    if (!isInitialized || !user) return;
    const prefillPrompt = sessionStorage.getItem('matrix_prefill_prompt');
    if (prefillPrompt) {
      sessionStorage.removeItem('matrix_prefill_prompt');
      setTimeout(() => handleSend(prefillPrompt), 100);
    }
  }, [isInitialized, user]);

  // Clear generated images when switching conversations
  useEffect(() => {
    setGeneratedImages([]);
  }, [currentConversationId]);

  const handleNewConversation = async () => {
    setCurrentConversationId(null);
    setActiveCustomGPT(null);
    setGeneratedImages([]);
  };

  const handleSelectConversation = (id: string) => {
    setCurrentConversationId(id);
    setSidebarOpen(false);
  };

  const handleSend = async (content: string, images?: string[], addons?: ActiveAddons) => {
    if (addons) setActiveAddons(addons);
    
    const imageCommand = detectImageCommand(content);
    
    // Ensure conversation exists first
    let convId = currentConversationId;
    if (!convId) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      convId = await createConversation(title, language);
      if (convId) {
        setCurrentConversationId(convId);
        // Wait for state to propagate
        await new Promise(resolve => setTimeout(resolve, 50));
      } else {
        return;
      }
    }

    if (imageCommand.type) {
      const isSticker = imageCommand.type === 'sticker';
      // Send the user message to chat first
      await sendMessage(content, images);
      
      // Then generate the image
      toast({
        title: isSticker ? "Creating sticker..." : "Generating image...",
        description: `"${imageCommand.prompt}"`,
      });
      const result = await generateImage(imageCommand.prompt, isSticker ? 'sticker' : 'default', isSticker);
      if (result) {
        setGeneratedImages(prev => [...prev, { url: result.url, prompt: imageCommand.prompt }]);
      }
      return;
    }
    
    await sendMessage(content, images);
  };

  const handleOpenCanvas = useCallback(() => {
    const lastAI = [...messages].reverse().find(m => m.role === 'assistant');
    if (!lastAI) return;
    const hasCode = lastAI.content.includes('```');
    setCanvasState({
      open: true,
      content: hasCode ? lastAI.content.replace(/```\w*\n?/g, '').replace(/```/g, '') : lastAI.content,
      type: hasCode ? "code" : "document",
    });
  }, [messages]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handleDeleteImage = (index: number) => {
    setGeneratedImages(prev => prev.filter((_, i) => i !== index));
    toast({ title: "Image removed" });
  };

  const handleDownloadImage = async (imageUrl: string) => {
    try {
      if (imageUrl.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = imageUrl;
        link.download = `matrix-image-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        window.open(imageUrl, '_blank');
      }
      toast({ title: "Image downloaded" });
    } catch {
      toast({ title: "Download failed", variant: "destructive" });
    }
  };

  const handleShareImage = async (imageUrl: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Matrix AI Image', url: imageUrl });
      } else {
        await navigator.clipboard.writeText(imageUrl);
        toast({ title: "Image URL copied" });
      }
    } catch {}
  };

  const detectMessageType = (content: string): 'code' | 'text' | 'list' | 'table' | 'explanation' => {
    if (content.includes('```')) return 'code';
    if (content.includes('|') && content.includes('---')) return 'table';
    if ((content.match(/^\s*[-*•]\s/gm) || []).length >= 3) return 'list';
    if (content.length > 500) return 'explanation';
    return 'text';
  };

  const getLastAIMessage = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return messages[i].content;
    }
    return '';
  };

  if (!isInitialized) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-foreground flex items-center justify-center mx-auto mb-3">
            <span className="text-xl font-medium text-background">M</span>
          </div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const lastAIMessage = getLastAIMessage();
  const showEmptyState = messages.length === 0 && !isCreatingConversation && generatedImages.length === 0;
  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <OfflineIndicator />

      <VoiceModePanel
        isOpen={showVoiceMode}
        onClose={() => setShowVoiceMode(false)}
        onSendMessage={handleSend}
        lastAIResponse={lastAIMessage}
        language={language}
        isAIResponding={isLoading}
      />

      {canvasState?.open && (
        <CanvasMode
          content={canvasState.content}
          type={canvasState.type}
          onClose={() => setCanvasState(null)}
          onUpdate={(newContent) => setCanvasState(prev => prev ? { ...prev, content: newContent } : null)}
          onSendMessage={(msg) => handleSend(`Regarding the canvas content: ${msg}`)}
        />
      )}
      
      {/* Scrim overlay for sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      
      <AppSidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={() => { handleNewConversation(); setSidebarOpen(false); }}
        onDeleteConversation={deleteConversation}
        onOpenSettings={() => navigate("/settings")}
        onSignOut={handleSignOut}
        onClose={() => setSidebarOpen(false)}
        isOpen={sidebarOpen}
        user={user}
      />

      <div className="flex-1 flex flex-col relative w-full max-w-full">
        {/* Android-style top app bar */}
        <header className="h-14 flex items-center justify-between px-2 md:px-4 z-20 bg-background border-b border-border">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="rounded-full h-10 w-10 text-foreground active:bg-accent">
              <Menu size={22} />
            </Button>
            
            {activeCustomGPT ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-sm">
                <span className="font-medium text-foreground text-sm">{activeCustomGPT.name}</span>
                <button onClick={() => setActiveCustomGPT(null)} className="text-muted-foreground hover:text-foreground ml-1 text-xs">×</button>
              </div>
            ) : (
              <AIModelSelector selectedModel={selectedModel} onModelChange={setSelectedModel} />
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <Button variant="ghost" size="icon" onClick={handleOpenCanvas} className="rounded-full h-10 w-10 text-muted-foreground active:bg-accent" title="Canvas">
                <Columns size={20} />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleNewConversation} className="rounded-full h-10 w-10 text-muted-foreground active:bg-accent" title="New chat">
              <Plus size={22} />
            </Button>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth">
          <AnimatePresence mode="wait">
            {showEmptyState ? (
              <motion.div key="empty" className="h-full flex flex-col items-center justify-center px-6"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                
                {/* Logo */}
                <div className="w-14 h-14 rounded-full bg-foreground flex items-center justify-center mb-5">
                  <span className="text-2xl font-medium text-background">M</span>
                </div>

                <h1 className="text-2xl font-medium text-foreground mb-2 text-center">
                  Hi, {userName}
                </h1>
                <p className="text-base text-muted-foreground mb-8 text-center">
                  How can I help you today?
                </p>
                
                {/* Suggestion chips */}
                <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
                  {[
                    { icon: <ImagePlus className="w-5 h-5" />, label: "Create image", action: () => handleSend("Create an image of a beautiful landscape") },
                    { icon: <Lightbulb className="w-5 h-5" />, label: "Brainstorm", action: () => handleSend("Help me brainstorm ideas") },
                    { icon: <FileText className="w-5 h-5" />, label: "Write text", action: () => handleSend("Help me write an essay") },
                    { icon: <Code className="w-5 h-5" />, label: "Write code", action: () => handleSend("Help me write code") },
                  ].map((item, i) => (
                    <button key={i} onClick={item.action} disabled={isLoading || isGeneratingImage}
                      className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-border text-sm text-foreground hover:bg-accent active:bg-accent/80 active:scale-[0.98] transition-all">
                      <span className="text-muted-foreground">{item.icon}</span>
                      <span className="font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="messages" className="max-w-3xl mx-auto px-4 md:px-6 pt-4 pb-32"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
                {messages.map((msg, index) => (
                  <motion.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15, delay: Math.min(index * 0.02, 0.3) }}>
                    <MessageBubbleV2
                      role={msg.role}
                      content={msg.content}
                      thought={msg.thought}
                      images={msg.images}
                      confidence={msg.confidence}
                      sources={msg.sources}
                      language={language}
                      onRegenerate={msg.role === 'assistant' && index === messages.length - 1 ? regenerateLastMessage : undefined}
                      onEdit={msg.role === 'user' ? (newContent) => editMessage(index, newContent) : undefined}
                    />
                  </motion.div>
                ))}

                {/* Generated Images inline */}
                {generatedImages.map((img, index) => (
                  <motion.div key={`img-${index}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}
                    className="mb-6">
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-background">M</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground mb-2">Generated image for "{img.prompt}"</p>
                        <div className="relative rounded-2xl overflow-hidden border border-border bg-secondary max-w-sm">
                          <img src={img.url} alt={img.prompt} className="w-full h-auto max-h-[300px] object-contain" />
                        </div>
                        <div className="flex items-center gap-1 mt-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent"
                            onClick={() => handleDownloadImage(img.url)}>
                            <Download size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent"
                            onClick={() => handleShareImage(img.url)}>
                            <Share2 size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive active:bg-accent"
                            onClick={() => handleDeleteImage(index)}>
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Loading / generating indicator */}
                {(isLoading || isGeneratingImage) && (
                  <div className="flex items-center gap-3 mb-4 py-2">
                    <div className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-medium text-background">M</span>
                    </div>
                    <ThinkingIndicatorV2 />
                    {isStreaming && (
                      <Button variant="outline" size="sm" onClick={stopGeneration}
                        className="ml-auto flex items-center gap-1.5 rounded-full text-xs h-8 px-4 active:scale-95">
                        <Square size={8} className="fill-current" /> Stop
                      </Button>
                    )}
                  </div>
                )}
                
                {!isLoading && lastAIMessage && messages.length > 0 && messages[messages.length - 1].role === 'assistant' && (
                  <SmartReplySuggestions lastMessage={lastAIMessage} messageType={detectMessageType(lastAIMessage)} onSuggestionClick={handleSend} />
                )}
                
                <div ref={messagesEndRef} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Input - pinned to bottom */}
        <div className="absolute bottom-0 left-0 right-0 px-4 md:px-6 pb-3 pt-2 bg-gradient-to-t from-background via-background to-transparent safe-area-bottom">
          <div className="max-w-3xl mx-auto">
            <FloatingInputV2
              onSend={handleSend}
              disabled={isLoading || isGeneratingImage}
              language={language}
              placeholder={activeCustomGPT ? `Message ${activeCustomGPT.name}...` : "Message Matrix AI..."}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
