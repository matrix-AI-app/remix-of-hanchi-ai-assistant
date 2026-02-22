import { useState, useRef, useEffect, useCallback, useMemo } from "react";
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
import { ToneSelector } from "@/components/ToneSelector";
import { KeyboardShortcutsModal } from "@/components/KeyboardShortcutsModal";
import { QuickSearchModal } from "@/components/QuickSearchModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { VoiceModePanel } from "@/components/VoiceModePanel";
import { CanvasMode } from "@/components/CanvasMode";
import { Menu, ImagePlus, Sparkles, PenLine, BookOpen, Square, Mic, Columns, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation } from "react-router-dom";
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

export default function Index() {
  const [language, setLanguage] = useState("en");
  const [selectedModel, setSelectedModel] = useState('gemini-flash');
  const [selectedTone, setSelectedTone] = useState('default');
  const [user, setUser] = useState<User | null>(null);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showQuickSearch, setShowQuickSearch] = useState(false);
  const [activeCustomGPT, setActiveCustomGPT] = useState<CustomGPT | null>(null);
  const [activeAddons, setActiveAddons] = useState<ActiveAddons>({});
  const [showVoiceMode, setShowVoiceMode] = useState(false);
  const [canvasState, setCanvasState] = useState<{ open: boolean; content: string; type: "code" | "document" } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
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
  }, [messages]);

  useEffect(() => {
    if (!isInitialized || !user) return;
    const prefillPrompt = sessionStorage.getItem('matrix_prefill_prompt');
    if (prefillPrompt) {
      sessionStorage.removeItem('matrix_prefill_prompt');
      setTimeout(() => handleSend(prefillPrompt), 100);
    }
  }, [isInitialized, user]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        switch (e.key.toLowerCase()) {
          case 'k': e.preventDefault(); setShowQuickSearch(true); break;
          case 'n': e.preventDefault(); handleNewConversation(); break;
          case 'p': e.preventDefault(); navigate('/prompts'); break;
          case ',': e.preventDefault(); navigate('/settings'); break;
          case '/': case '?': e.preventDefault(); setShowShortcuts(true); break;
          case 'b': e.preventDefault(); setSidebarOpen(prev => !prev); break;
        }
      }
      if (e.key === 'Escape') { setShowShortcuts(false); setShowQuickSearch(false); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const handleNewConversation = async () => {
    setIsCreatingConversation(true);
    setCurrentConversationId(null);
    setActiveCustomGPT(null);
    setTimeout(() => setIsCreatingConversation(false), 100);
  };

  const handleSend = async (content: string, images?: string[], addons?: ActiveAddons) => {
    if (addons) setActiveAddons(addons);
    
    const imageCommand = detectImageCommand(content);
    if (imageCommand.type) {
      const isSticker = imageCommand.type === 'sticker';
      toast({
        title: isSticker ? "Creating sticker..." : "Generating image...",
        description: `"${imageCommand.prompt}"`,
      });
      const result = await generateImage(imageCommand.prompt, isSticker ? 'sticker' : 'default', isSticker);
      if (result) {
        await sendMessage(content, images);
      }
      return;
    }
    
    if (!currentConversationId) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      createConversation(title, language).then(convId => {
        if (convId) setCurrentConversationId(convId);
      });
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
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center mx-auto mb-3">
            <span className="text-lg font-semibold text-primary-foreground">M</span>
          </div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const lastAIMessage = getLastAIMessage();
  const showEmptyState = messages.length === 0 && !isCreatingConversation;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <OfflineIndicator />
      
      <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
      <QuickSearchModal open={showQuickSearch} onOpenChange={setShowQuickSearch}
        conversations={conversations}
        onSelectConversation={(id) => { setCurrentConversationId(id); setShowQuickSearch(false); }}
        onNewConversation={handleNewConversation}
      />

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
        <div className="fixed inset-0 bg-black/20 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      
      <AppSidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={(id) => { setCurrentConversationId(id); setSidebarOpen(false); }}
        onNewConversation={() => { handleNewConversation(); setSidebarOpen(false); }}
        onDeleteConversation={deleteConversation}
        onOpenSettings={() => navigate("/settings")}
        onSignOut={handleSignOut}
        onClose={() => setSidebarOpen(false)}
        isOpen={sidebarOpen}
        user={user}
      />

      <div className="flex-1 flex flex-col relative w-full max-w-full">
        {/* Header */}
        <header className="h-12 flex items-center justify-between px-3 md:px-4 z-20 border-b border-border bg-background">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="md:hidden rounded-lg h-9 w-9 text-muted-foreground">
              <Menu size={18} />
            </Button>
            
            {activeCustomGPT ? (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-accent text-sm">
                <span>{activeCustomGPT.emoji}</span>
                <span className="font-medium text-foreground text-sm">{activeCustomGPT.name}</span>
                <button onClick={() => setActiveCustomGPT(null)} className="text-muted-foreground hover:text-foreground ml-1 text-xs">×</button>
              </div>
            ) : (
              <AIModelSelector selectedModel={selectedModel} onModelChange={setSelectedModel} />
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <ToneSelector selectedTone={selectedTone} onToneChange={setSelectedTone} />
            
            <Button variant="ghost" size="icon" onClick={() => setShowVoiceMode(true)} className="rounded-lg h-8 w-8 text-muted-foreground hover:text-foreground" title="Voice">
              <Mic size={16} />
            </Button>

            {messages.length > 0 && (
              <Button variant="ghost" size="icon" onClick={handleOpenCanvas} className="rounded-lg h-8 w-8 text-muted-foreground hover:text-foreground" title="Canvas">
                <Columns size={16} />
              </Button>
            )}

            <Button variant="ghost" size="icon" onClick={handleNewConversation} className="rounded-lg h-8 w-8 text-muted-foreground hover:text-foreground" title="New chat">
              <Plus size={18} />
            </Button>
            
            <ThemeToggle />
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth">
          <AnimatePresence mode="wait">
            {showEmptyState ? (
              <motion.div key="empty" className="h-full flex flex-col items-center justify-center px-4 max-w-2xl mx-auto"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                
                <h1 className="text-2xl md:text-3xl font-semibold text-foreground mb-8 text-center">
                  {activeCustomGPT ? `Chat with ${activeCustomGPT.name}` : "What can I help with?"}
                </h1>
                
                {/* Input in center for empty state */}
                <div className="w-full mb-6">
                  <FloatingInputV2
                    onSend={handleSend}
                    disabled={isLoading || isGeneratingImage}
                    language={language}
                    placeholder={activeCustomGPT ? `Message ${activeCustomGPT.name}...` : "Message Matrix AI..."}
                  />
                </div>
                
                {/* Quick suggestion pills */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {[
                    { icon: <ImagePlus className="w-3.5 h-3.5" />, label: "Create image", action: () => handleSend("Create an image of a beautiful landscape") },
                    { icon: <Sparkles className="w-3.5 h-3.5" />, label: "Surprise me", action: () => handleSend("Tell me an interesting fact") },
                    { icon: <PenLine className="w-3.5 h-3.5" />, label: "Help me write", action: () => handleSend("Help me write a professional email") },
                    { icon: <BookOpen className="w-3.5 h-3.5" />, label: "Prompts", action: () => navigate("/prompts") },
                  ].map((item, i) => (
                    <button key={i} onClick={item.action} disabled={isLoading || isGeneratingImage}
                      className="flex items-center gap-2 px-4 py-2 rounded-full border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors press-effect">
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="messages" className="max-w-3xl mx-auto px-4 md:px-6 pt-4 pb-44"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
                {messages.map((msg, index) => (
                  <motion.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15, delay: index * 0.02 }}>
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
                
                {isLoading && (
                  <div className="flex items-center gap-3 mb-4 py-2">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-primary-foreground">M</span>
                    </div>
                    <ThinkingIndicatorV2 />
                    {isStreaming && (
                      <Button variant="outline" size="sm" onClick={stopGeneration}
                        className="ml-auto flex items-center gap-1.5 rounded-full text-xs h-7 px-3">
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

        {/* Floating Input - only when messages exist */}
        {messages.length > 0 && (
          <div className="absolute bottom-0 left-0 right-0 px-4 md:px-6 pb-4 pt-3 z-20 bg-gradient-to-t from-background via-background to-transparent">
            <div className="max-w-3xl mx-auto">
              <FloatingInputV2
                onSend={handleSend}
                disabled={isLoading || isGeneratingImage}
                language={language}
                placeholder={activeCustomGPT ? `Message ${activeCustomGPT.name}...` : "Message Matrix AI..."}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
