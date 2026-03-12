import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import { useConversationHistory } from "@/hooks/useConversationHistory";
import { useUserMemory } from "@/hooks/useUserMemory";
import { useImageGeneration, detectImageCommand } from "@/hooks/useImageGeneration";
import { useMediaProcessing } from "@/hooks/useMediaProcessing";
import { MessageBubbleV2 } from "@/components/MessageBubbleV2";
import { FloatingInputV2 } from "@/components/FloatingInputV2";
import { ActiveAddons } from "@/components/EnhancedPlusMenu";
import { MediaFile } from "@/hooks/useMediaUpload";
import { AppSidebar } from "@/components/AppSidebar";
import { ThinkingIndicatorV2 } from "@/components/ThinkingIndicatorV2";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { SmartReplySuggestions } from "@/components/SmartReplySuggestions";
import { AIModelSelector } from "@/components/AIModelSelector";
import { VoiceModePanel } from "@/components/VoiceModePanel";
import { CanvasMode } from "@/components/CanvasMode";
import { PromptQuickAccess } from "@/components/PromptQuickAccess";
import { Menu, ImagePlus, Lightbulb, FileText, Code, Square, Columns, Plus, Download, Trash2, Share2, Edit3, Search, BookOpen, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { User } from "@supabase/supabase-js";
import { analytics } from "@/utils/analytics";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  const [activeCustomGPT, setActiveCustomGPT] = useState<CustomGPT | null>(null);
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const [showVoiceMode, setShowVoiceMode] = useState(false);
  const [canvasState, setCanvasState] = useState<{ open: boolean; content: string; type: "code" | "document" } | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageInChat[]>([]);
  const [showPromptAccess, setShowPromptAccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { isGenerating: isGeneratingImage, generateImage } = useImageGeneration();
  const { isProcessing: isMediaProcessing, summarizeConversation, autoTagConversation, smartSearch, transcribeAudio, analyzeVideo } = useMediaProcessing();
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<string>("");
  const [showSummaryDialog, setShowSummaryDialog] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [conversationTags, setConversationTags] = useState<string[]>([]);

  const { conversations, isLoading: loadingHistory, createConversation, deleteConversation, pinConversation } = 
    useConversationHistory(user?.id || null);
  
  const [announcements, setAnnouncements] = useState<{ id: string; title: string; content: string; priority: string }[]>([]);
  const [dismissedAnnouncements, setDismissedAnnouncements] = useState<Set<string>>(new Set());
  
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
    // Load announcements
    supabase.from('announcements').select('id, title, content, priority').eq('is_active', true)
      .order('created_at', { ascending: false }).limit(3)
      .then(({ data }) => { if (data) setAnnouncements(data); });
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

  const handleSend = async (content: string, images?: string[], addons?: ActiveAddons, mediaFilesArg?: MediaFile[]) => {
    if (addons) setActiveAddons(addons);
    
    const imageCommand = detectImageCommand(content);
    
    // Create conversation if needed, get the ID directly
    let convId = currentConversationId;
    if (!convId) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      convId = await createConversation(title, language);
      if (convId) {
        setCurrentConversationId(convId);
      } else {
        return;
      }
    }

    if (imageCommand.type) {
      const isSticker = imageCommand.type === 'sticker';
      // Send user message with override convId to avoid race condition
      await sendMessage(content, images, convId);
      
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
    
    // Process media files (audio/video) before sending
    if (mediaFilesArg && mediaFilesArg.length > 0) {
      const mediaContextParts: string[] = [];
      for (const mf of mediaFilesArg) {
        if (mf.mediaType === 'audio') {
          toast({ title: "🎵 Transcribing audio...", description: mf.name });
          const result = await transcribeAudio(mf.base64, mf.type, mf.name);
          if (result?.text) {
            mediaContextParts.push(`[Audio transcription of "${mf.name}"]: ${result.text}`);
          }
        } else if (mf.mediaType === 'video') {
          toast({ title: "🎬 Analyzing video...", description: mf.name });
          const result = await analyzeVideo(mf.base64, mf.type);
          if (result?.text) {
            mediaContextParts.push(`[Video analysis of "${mf.name}"]: ${result.text}`);
          }
        }
      }
      if (mediaContextParts.length > 0) {
        content = content + "\n\n" + mediaContextParts.join("\n\n");
      }
    }

    // Pass convId directly to sendMessage to avoid stale closure
    await sendMessage(content, images, convId);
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

  const handleEditImage = async (imageUrl: string, prompt: string) => {
    const editPrompt = window.prompt("Describe how to edit this image:", "");
    if (!editPrompt) return;
    toast({ title: "Editing image...", description: editPrompt });
    const result = await generateImage(`${editPrompt}. Original: ${prompt}`, 'creative');
    if (result) {
      setGeneratedImages(prev => [...prev, { url: result.url, prompt: editPrompt }]);
    }
  };

  const handlePromptSelect = (promptText: string) => {
    setShowPromptAccess(false);
    // Prefill the input instead of auto-sending — handled by FloatingInputV2
    // For now we send it, but the prompt library provides editable prompts
    handleSend(promptText);
  };

  const handlePlusMenuAction = (action: string, data?: any) => {
    if (action === "prompt_library") {
      setShowPromptAccess(true);
    }
  };

  const handleSummarize = async () => {
    if (messages.length < 2) return;
    const text = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const result = await summarizeConversation(text);
    if (result?.text) {
      setSummaryText(result.text);
      setShowSummaryDialog(true);
    }
  };

  const handleAutoTag = async () => {
    if (messages.length < 2) return;
    const text = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const result = await autoTagConversation(text);
    if (result?.tags) {
      setConversationTags(result.tags);
      toast({ title: "Tags generated", description: result.tags.join(', ') });
    }
  };

  const handleSmartSearch = async () => {
    if (!searchQuery.trim()) return;
    const text = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const result = await smartSearch(searchQuery, text);
    if (result?.text) {
      setSearchResults(result.text);
    }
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
  const showEmptyState = messages.length === 0 && generatedImages.length === 0;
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
      
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      
      <AppSidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={() => { handleNewConversation(); setSidebarOpen(false); }}
        onDeleteConversation={deleteConversation}
        onPinConversation={pinConversation}
        onOpenSettings={() => navigate("/settings")}
        onSignOut={handleSignOut}
        onClose={() => setSidebarOpen(false)}
        isOpen={sidebarOpen}
        onOpenPromptLibrary={() => setShowPromptAccess(true)}
        user={user}
      />

      <PromptQuickAccess
        isOpen={showPromptAccess}
        onClose={() => setShowPromptAccess(false)}
        onSelectPrompt={handlePromptSelect}
      />

      <div className="flex-1 flex flex-col relative w-full max-w-full">
        {/* Top app bar */}
        <header className="h-14 flex items-center justify-between px-2 md:px-4 z-20 bg-background border-b border-border flex-shrink-0">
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
          
          <div className="flex items-center gap-0.5">
            {messages.length > 1 && (
              <>
                <Button variant="ghost" size="icon" onClick={() => setShowSearchDialog(true)} className="rounded-full h-9 w-9 text-muted-foreground active:bg-accent" title="Smart Search">
                  <Search size={18} />
                </Button>
                <Button variant="ghost" size="icon" onClick={handleSummarize} disabled={isMediaProcessing} className="rounded-full h-9 w-9 text-muted-foreground active:bg-accent" title="Summarize">
                  <BookOpen size={18} />
                </Button>
                <Button variant="ghost" size="icon" onClick={handleAutoTag} disabled={isMediaProcessing} className="rounded-full h-9 w-9 text-muted-foreground active:bg-accent" title="Auto-tag">
                  <Tag size={18} />
                </Button>
              </>
            )}
            {messages.length > 0 && (
              <Button variant="ghost" size="icon" onClick={handleOpenCanvas} className="rounded-full h-9 w-9 text-muted-foreground active:bg-accent" title="Canvas">
                <Columns size={18} />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleNewConversation} className="rounded-full h-9 w-9 text-muted-foreground active:bg-accent" title="New chat">
              <Plus size={20} />
            </Button>
          </div>
        </header>

        {/* Announcement Banner */}
        {announcements.filter(a => !dismissedAnnouncements.has(a.id)).slice(0, 1).map(a => (
          <div key={a.id} className={`flex items-center gap-3 px-4 py-2.5 text-sm border-b border-border ${
            a.priority === 'urgent' ? 'bg-destructive/10 text-destructive' : 'bg-primary/5 text-foreground'
          }`}>
            <span className="flex-1">{a.title}: {a.content}</span>
            <button onClick={() => setDismissedAnnouncements(prev => new Set([...prev, a.id]))}
              className="text-muted-foreground hover:text-foreground text-xs">✕</button>
          </div>
        ))}

        {/* Conversation Tags */}
        {conversationTags.length > 0 && (
          <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border/50 overflow-x-auto">
            <Tag size={12} className="text-muted-foreground flex-shrink-0" />
            {conversationTags.map((tag, i) => (
              <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium whitespace-nowrap">{tag}</span>
            ))}
          </div>
        )}

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth min-h-0">
          <AnimatePresence mode="wait">
            {showEmptyState ? (
              <motion.div key="empty" className="h-full flex flex-col items-center justify-center px-6 relative"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                
                {/* Subtle dot pattern */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
                  backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }} />

                <div className="w-14 h-14 rounded-full bg-foreground flex items-center justify-center mb-5 relative z-10">
                  <span className="text-2xl font-medium text-background">M</span>
                </div>

                <h1 className="text-2xl font-semibold text-foreground mb-2 text-center relative z-10">
                  Hi, {userName}
                </h1>
                <p className="text-base text-muted-foreground mb-8 text-center relative z-10">
                  How can I help you today?
                </p>
                
                <div className="grid grid-cols-2 gap-3 w-full max-w-sm relative z-10">
                  {[
                    { icon: <ImagePlus className="w-5 h-5" />, label: "Create image", action: () => handleSend("Create an image of a beautiful landscape") },
                    { icon: <Lightbulb className="w-5 h-5" />, label: "Brainstorm", action: () => handleSend("Help me brainstorm ideas") },
                    { icon: <FileText className="w-5 h-5" />, label: "Write text", action: () => handleSend("Help me write an essay") },
                    { icon: <Code className="w-5 h-5" />, label: "Write code", action: () => handleSend("Help me write code") },
                  ].map((item, i) => (
                    <motion.button key={i} onClick={item.action} disabled={isLoading || isGeneratingImage}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.06 }}
                      className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-border text-sm text-foreground hover:bg-accent hover:border-primary/20 active:scale-[0.97] transition-all">
                      <span className="text-muted-foreground">{item.icon}</span>
                      <span className="font-medium">{item.label}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="messages" className="max-w-3xl mx-auto px-4 md:px-6 pt-4 pb-6"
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
                          <img src={img.url} alt={img.prompt} className="w-full h-auto max-h-[400px] object-contain" />
                        </div>
                        <div className="flex items-center gap-1 mt-2">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent"
                            onClick={() => handleEditImage(img.url, img.prompt)} title="Edit image">
                            <Edit3 size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent"
                            onClick={() => handleDownloadImage(img.url)} title="Download">
                            <Download size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground active:bg-accent"
                            onClick={() => handleShareImage(img.url)} title="Share">
                            <Share2 size={16} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive active:bg-accent"
                            onClick={() => handleDeleteImage(index)} title="Delete">
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}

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

        {/* Input - fixed at bottom */}
        <div className="flex-shrink-0 px-4 md:px-6 pb-3 pt-2 bg-background border-t border-border/50">
          <div className="max-w-3xl mx-auto">
            <FloatingInputV2
              onSend={handleSend}
              disabled={isLoading || isGeneratingImage}
              language={language}
              placeholder={activeCustomGPT ? `Message ${activeCustomGPT.name}...` : "Message Matrix AI..."}
              onPromptLibrary={() => setShowPromptAccess(true)}
            />
          </div>
        </div>
      </div>

      {/* Summary Dialog */}
      <Dialog open={showSummaryDialog} onOpenChange={setShowSummaryDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><BookOpen size={18} /> Conversation Summary</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="prose prose-sm dark:prose-invert text-sm whitespace-pre-wrap">{summaryText}</div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Smart Search Dialog */}
      <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Search size={18} /> Smart Search</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2">
            <Input placeholder="Search messages..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSmartSearch()}
              className="flex-1" />
            <Button onClick={handleSmartSearch} disabled={isMediaProcessing || !searchQuery.trim()} size="sm">
              {isMediaProcessing ? "Searching..." : "Search"}
            </Button>
          </div>
          {searchResults && (
            <ScrollArea className="max-h-[40vh] mt-3">
              <div className="text-sm whitespace-pre-wrap text-foreground">{searchResults}</div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
