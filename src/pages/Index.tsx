import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import { useConversationHistory } from "@/hooks/useConversationHistory";
import { useUserMemory } from "@/hooks/useUserMemory";
import { useImageGeneration, detectImageCommand } from "@/hooks/useImageGeneration";
import { useMediaProcessing } from "@/hooks/useMediaProcessing";
import * as pdfjsLib from "pdfjs-dist";
import * as mammoth from "mammoth";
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
import { VideoStudioModal } from "@/components/video-creator/VideoStudioModal";
import { IridescentOrb } from "@/components/IridescentOrb";
import { Menu, ImagePlus, Code2, Square, Columns, Plus, Download, Trash2, Share2, Edit3, Clapperboard, RefreshCw, Search, ArrowUpRight } from "lucide-react";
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

const decodeBase64 = (value: string) => {
  const bytes = Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
  return bytes;
};

const extractLocalDocument = async (file: MediaFile) => {
  const bytes = decodeBase64(file.base64);
  const lowerName = file.name.toLowerCase();

  if (file.type.startsWith("text/") || lowerName.endsWith(".md") || lowerName.endsWith(".markdown") || lowerName.endsWith(".json")) {
    return new TextDecoder().decode(bytes).slice(0, 120_000);
  }

  if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || lowerName.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ arrayBuffer: bytes.buffer });
    return result.value.slice(0, 120_000);
  }

  if (file.type === "application/pdf" || lowerName.endsWith(".pdf")) {
    const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 40); pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      pageTexts.push(textContent.items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    return pageTexts.join("\n\n").slice(0, 120_000);
  }

  return "";
};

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
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoStudioOpen, setVideoStudioOpen] = useState(false);
  const [showPromptAccess, setShowPromptAccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { isGenerating: isGeneratingImage, generateImage } = useImageGeneration();
  const { isProcessing: isMediaProcessing, transcribeAudio, analyzeVideo } = useMediaProcessing();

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
      // Image requests are not sent to chat; the result appears inline instead.
      toast({
        title: isSticker ? "Creating sticker..." : "Generating image...",
        description: `"${imageCommand.prompt}"`,
      });
      const result = await generateImage(imageCommand.prompt, isSticker ? 'sticker' : 'default', isSticker);
      if (result) {
        setGeneratedImages(prev => [...prev, { url: result.url, prompt: imageCommand.prompt }]);
      } else {
        toast({ title: "Couldn't create image", description: "Try again in a moment.", variant: "destructive" });
      }
      return;
    }
    
    if (mediaFilesArg && mediaFilesArg.length > 0) {
      const mediaContextParts: string[] = [];
      for (const mf of mediaFilesArg) {
        if (mf.mediaType === 'audio') {
           toast({ title: "Transcribing audio...", description: mf.name });
          const result = await transcribeAudio(mf.base64, mf.type, mf.name);
          if (result?.text) {
            mediaContextParts.push(`[Audio transcription of "${mf.name}"]: ${result.text}`);
          }
        } else if (mf.mediaType === 'video') {
           toast({ title: "Analyzing video...", description: mf.name });
           const result = await analyzeVideo(mf.preview?.split(',')[1] || mf.base64, mf.preview ? 'image/jpeg' : mf.type);
          if (result?.text) {
            mediaContextParts.push(`[Video analysis of "${mf.name}"]: ${result.text}`);
          }
        } else if (mf.mediaType === 'document') {
          toast({ title: "Reading document...", description: mf.name });
          try {
            const text = await extractLocalDocument(mf);
            if (text) {
              mediaContextParts.push(`[Document "${mf.name}"]:\n${text}`);
            }
          } catch (error) {
            console.error("Document extraction failed:", error);
            toast({ title: "Could not read document", description: "This file could not be extracted in the browser.", variant: "destructive" });
          }
        }
      }
      if (mediaContextParts.length > 0) {
        content = content + "\n\n" + mediaContextParts.join("\n\n");
      }
    }

    await sendMessage(content, images, convId, undefined, {
      model: selectedModel,
      tone: selectedTone,
      thinkMode: addons?.thinking ?? activeAddons.thinking ?? false,
      searchWeb: addons?.search ?? activeAddons.search ?? false,
      deepResearch: addons?.deepResearch ?? activeAddons.deepResearch ?? false,
      customSystemPrompt: activeCustomGPT?.systemPrompt || "",
    });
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
    handleSend(promptText);
  };

  const handleVideoCreate = (prompt: string) => {
    setVideoPrompt(prompt);
    setVideoStudioOpen(true);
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
          <div className="w-10 h-10 rounded-full bg-foreground flex items-center justify-center mx-auto mb-3">
            <span className="text-lg font-medium text-background">M</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const lastAIMessage = getLastAIMessage();
  const showEmptyState = messages.length === 0 && generatedImages.length === 0;
  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "User";

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden pearl-shell">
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
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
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

      <VideoStudioModal open={videoStudioOpen} onOpenChange={setVideoStudioOpen} initialPrompt={videoPrompt} onSendToChat={text => handleSend(text)} />

      <div className="flex-1 flex flex-col relative w-full max-w-full min-h-0">
        {/* Header — clean ChatGPT style */}
          <header className="h-16 flex items-center justify-between px-3 md:px-6 z-20 bg-background/30 backdrop-blur-xl border-b border-foreground/5 flex-shrink-0">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="rounded-full h-10 w-10 bg-card/70 shadow-sm text-foreground active:scale-95">
              <Menu size={20} />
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
            {messages.length > 0 && (
              <Button variant="ghost" size="icon" onClick={handleOpenCanvas} className="rounded-full h-9 w-9 text-muted-foreground active:scale-95" title="Canvas">
                <Columns size={18} />
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={handleNewConversation} className="rounded-full h-10 w-10 bg-card/70 shadow-sm text-muted-foreground active:scale-95" title="New chat">
              <Plus size={20} />
            </Button>
          </div>
        </header>

        {/* Announcement Banner */}
        {announcements.filter(a => !dismissedAnnouncements.has(a.id)).slice(0, 1).map(a => (
          <div key={a.id} className={`flex items-center gap-3 px-4 py-2 text-sm ${
            a.priority === 'urgent' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground'
          }`}>
            <span className="flex-1 text-xs">{a.title}: {a.content}</span>
            <button onClick={() => setDismissedAnnouncements(prev => new Set([...prev, a.id]))}
              className="text-muted-foreground hover:text-foreground text-xs">✕</button>
          </div>
        ))}

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth min-h-0">
          <AnimatePresence mode="wait">
            {showEmptyState ? (
               <motion.div key="empty" className="min-h-full flex flex-col items-center justify-center px-4 py-5 md:py-8 relative overflow-hidden"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                 <div className="relative z-10 w-full max-w-[620px]">
                   <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', damping: 25, stiffness: 180 }} className="mb-5 md:mb-8 text-center">
                      <IridescentOrb size="md" label="Matrix AI" className="mx-auto mb-6" />
                      <p className="text-[11px] uppercase tracking-[0.22em] text-primary font-bold mb-3">Matrix AI / Workspace</p>
                      <h1 className="text-4xl md:text-5xl text-foreground leading-[1.08]">Hi {userName.split(' ')[0]},<br />how can I help today?</h1>
                      <p className="text-base text-muted-foreground mt-4">A calmer place to think, make, and move.</p>
                   </motion.div>
                   <div className="grid grid-cols-2 gap-2.5 md:gap-3 w-full">
                   {[
                       { icon: <ImagePlus size={19} />, label: "Visual synthesis", description: "Create an image", tint: "text-emerald-400 bg-emerald-400/10", action: () => handleSend("Create an image of a quiet coastal city at sunrise") },
                       { icon: <Clapperboard size={19} />, label: "Video & motion", description: "Direct a new scene", tint: "text-amber-400 bg-amber-400/10", action: () => handleVideoCreate("") },
                       { icon: <Search size={19} />, label: "Deep research", description: "Explore an idea", tint: "text-sky-400 bg-sky-400/10", action: () => handleSend("What are today's important world news stories?", undefined, { search: true, deepResearch: true }) },
                       { icon: <Code2 size={19} />, label: "Code canvas", description: "Build with clarity", tint: "text-violet-400 bg-violet-400/10", action: () => handleSend("Help me write code") },
                  ].map((item, i) => (
                      <motion.div key={item.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .07, type: 'spring', damping: 26 }} whileTap={{ scale: .98 }} className="min-w-0">
                         <Button variant="outline" onClick={item.action} disabled={isLoading || isGeneratingImage}
                            className="group flex w-full h-full min-h-[118px] items-start gap-3 p-4 overflow-hidden rounded-3xl border-foreground/10 bg-card/70 backdrop-blur-md hover:border-primary/40 hover:shadow-glow transition-all text-left whitespace-normal">
                           <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.tint}`}>{item.icon}</span>
                           <span className="min-w-0 pt-0.5"><p className="text-base font-semibold text-foreground leading-tight">{item.label}</p><p className="text-sm text-muted-foreground mt-1 leading-snug">{item.description}</p><ArrowUpRight size={15} className="mt-3 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
                        </Button>
                      </motion.div>
                  ))}
                   </div>
                 </div>
              </motion.div>
            ) : (
              <motion.div key="messages" className="max-w-3xl mx-auto px-4 md:px-6 pt-4 pb-4"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
                {messages.map((msg, index) => (
                  <MessageBubbleV2
                    key={index}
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
                ))}

                {/* Generated Images */}
                {generatedImages.map((img, index) => (
                  <div key={`img-${index}`} className="mb-6">
                    <div className="flex gap-3">
                       <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                         <span className="text-[11px] font-medium text-primary-foreground">M</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground mb-2">Generated: "{img.prompt}"</p>
                         <div className="rounded-lg overflow-hidden border border-border max-w-sm">
                          <img src={img.url} alt={img.prompt} className="w-full h-auto" />
                        </div>
                        <div className="flex items-center gap-1 mt-2">
                           <Button variant="ghost" size="icon" title="Edit image" className="h-8 w-8 rounded-full text-muted-foreground active:scale-95"
                             onClick={() => handleEditImage(img.url, img.prompt)}><Edit3 size={15} /></Button>
                           <Button variant="ghost" size="icon" title="Regenerate image" className="h-8 w-8 rounded-full text-muted-foreground active:scale-95"
                             onClick={async () => { const result = await generateImage(img.prompt); if (result) setGeneratedImages(prev => [...prev, { url: result.url, prompt: img.prompt }]); }}><RefreshCw size={15} /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground active:scale-95"
                            onClick={() => handleDownloadImage(img.url)}><Download size={14} /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground active:scale-95"
                            onClick={() => handleShareImage(img.url)}><Share2 size={14} /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive active:scale-95"
                            onClick={() => handleDeleteImage(index)}><Trash2 size={14} /></Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {(isLoading || isGeneratingImage) && (
                  <div className="flex items-center gap-3 mb-4 py-2">
                     <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                       <span className="text-[11px] font-medium text-primary-foreground">M</span>
                    </div>
                    <ThinkingIndicatorV2 />
                    {isStreaming && (
                      <Button variant="outline" size="sm" onClick={stopGeneration}
                        className="ml-auto flex items-center gap-1.5 rounded-full text-xs h-7 px-3 active:scale-95">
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

        {/* Input — always visible at bottom */}
        <div className="flex-shrink-0 px-3 md:px-6 pb-3 pt-1.5 bg-background">
          <div className="max-w-3xl mx-auto glass-surface rounded-[1.75rem] p-1.5">
            <FloatingInputV2
              onSend={handleSend}
              disabled={isLoading || isGeneratingImage}
              language={language}
              placeholder={activeCustomGPT ? `Message ${activeCustomGPT.name}...` : "Message Matrix AI..."}
               onPromptLibrary={() => setShowPromptAccess(true)}
               onVideoCreate={handleVideoCreate}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
