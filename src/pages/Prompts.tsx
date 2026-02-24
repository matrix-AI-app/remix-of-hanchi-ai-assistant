import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { BottomNavBar } from "@/components/BottomNavBar";
import { 
  ArrowLeft, Search, Code, 
  MessageSquare, Sparkles, PenTool, GraduationCap,
  TrendingUp, Heart, Music, Edit3, Send, Copy, Check,
  Briefcase, Globe, Utensils, Languages
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PromptTemplate {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  prompt: string;
  category: string;
}

const PROMPT_TEMPLATES: PromptTemplate[] = [
  { id: "email-formal", icon: <MessageSquare size={18} />, title: "Professional Email", description: "Write a formal business email", prompt: "Write a professional email for the following situation. Make it clear, concise, and appropriately formal:\n\n[Describe your situation here]", category: "writing" },
  { id: "email-job", icon: <TrendingUp size={18} />, title: "Job Application", description: "Apply for a job position", prompt: "Write a compelling job application email for the position of [JOB TITLE] at [COMPANY]. Highlight my experience in [YOUR SKILLS] and my passion for [INDUSTRY/FIELD].", category: "writing" },
  { id: "cv-writer", icon: <PenTool size={18} />, title: "CV/Resume Helper", description: "Improve your CV content", prompt: "Help me write a strong professional summary for my CV. I am a [YOUR PROFESSION] with [X] years of experience in [YOUR FIELD]. My key skills include [SKILLS]. Make it compelling and under 4 sentences.", category: "writing" },
  { id: "essay-writer", icon: <PenTool size={18} />, title: "Essay Writer", description: "Write a well-structured essay", prompt: "Write an essay on the topic: [YOUR TOPIC]. Use clear language with simple vocabulary. Make it sound natural and human.", category: "writing" },
  { id: "improve-text", icon: <Sparkles size={18} />, title: "Improve My Text", description: "Make your writing better", prompt: "Improve this text. Make it clearer, more engaging, and fix any grammar issues while keeping my voice:\n\n[PASTE YOUR TEXT HERE]", category: "writing" },
  { id: "summarize", icon: <PenTool size={18} />, title: "Summarize Text", description: "Get key points quickly", prompt: "Summarize this text in bullet points. Give me the 5 most important points:\n\n[PASTE YOUR TEXT HERE]", category: "writing" },
  { id: "instagram-caption", icon: <Heart size={18} />, title: "Instagram Caption", description: "Catchy captions for posts", prompt: "Write 3 engaging Instagram captions for a photo of [DESCRIBE YOUR PHOTO]. Include relevant hashtags.", category: "social" },
  { id: "tiktok-script", icon: <Music size={18} />, title: "TikTok Script", description: "Viral video script ideas", prompt: "Write a short TikTok video script (30-60 seconds) about [YOUR TOPIC]. Make it engaging, with a hook at the start and a call-to-action at the end.", category: "social" },
  { id: "linkedin-post", icon: <TrendingUp size={18} />, title: "LinkedIn Post", description: "Professional social content", prompt: "Write a professional LinkedIn post about [YOUR TOPIC]. Make it insightful, include a personal angle, and end with a question.", category: "social" },
  { id: "whatsapp-message", icon: <MessageSquare size={18} />, title: "WhatsApp Message", description: "Draft the perfect message", prompt: "Help me write a WhatsApp message to [RECIPIENT] about [TOPIC]. The tone should be [formal/casual/friendly].", category: "social" },
  { id: "explain-concept", icon: <GraduationCap size={18} />, title: "Simple Explanation", description: "Explain like I'm a beginner", prompt: "Explain [CONCEPT] in simple terms. Use everyday examples and avoid jargon.", category: "learning" },
  { id: "exam-prep", icon: <GraduationCap size={18} />, title: "Exam Preparation", description: "Exam preparation help", prompt: "Help me prepare for my [SUBJECT] exam. Explain [TOPIC] clearly and give me practice questions with answers.", category: "learning" },
  { id: "math-solver", icon: <Code size={18} />, title: "Math Problem Solver", description: "Step-by-step solutions", prompt: "Solve this math problem step by step. Explain each step clearly so I can understand:\n\n[YOUR MATH PROBLEM]", category: "learning" },
  { id: "write-code", icon: <Code size={18} />, title: "Write Code", description: "Generate code for your task", prompt: "Write code in [LANGUAGE] to [DESCRIBE WHAT YOU WANT]. Include comments explaining the logic.", category: "coding" },
  { id: "debug-code", icon: <Code size={18} />, title: "Debug My Code", description: "Find and fix errors", prompt: "Debug this code. Explain what's wrong and provide the fixed version:\n\n```\n[PASTE YOUR CODE HERE]\n```", category: "coding" },
  { id: "explain-code", icon: <Code size={18} />, title: "Explain Code", description: "Understand code better", prompt: "Explain this code line by line in simple terms:\n\n```\n[PASTE CODE HERE]\n```", category: "coding" },
  { id: "business-plan", icon: <Briefcase size={18} />, title: "Business Plan", description: "Structure your business idea", prompt: "Create a business plan outline for [BUSINESS IDEA]. Include: Executive Summary, Market Analysis, Products/Services, Marketing Strategy, Financial Projections.", category: "business" },
  { id: "marketing-copy", icon: <Sparkles size={18} />, title: "Marketing Copy", description: "Persuasive ad content", prompt: "Write marketing copy for [PRODUCT/SERVICE]. Target audience: [AUDIENCE]. Highlight benefits, create urgency, and include a strong call-to-action.", category: "business" },
  { id: "story-writer", icon: <Heart size={18} />, title: "Story Writer", description: "Creative fiction", prompt: "Write a short story about [TOPIC/THEME]. Make it engaging with vivid descriptions and interesting characters.", category: "creative" },
  { id: "song-lyrics", icon: <Music size={18} />, title: "Song Lyrics", description: "Music lyrics generator", prompt: "Write lyrics for a [GENRE] song about [TOPIC]. Include verse, chorus, and bridge.", category: "creative" },
  { id: "recipe", icon: <Utensils size={18} />, title: "Recipe Helper", description: "Cooking instructions", prompt: "Give me the recipe for [DISH]. Include ingredients with quantities, step-by-step instructions, and cooking tips.", category: "everyday" },
  { id: "translate", icon: <Languages size={18} />, title: "Translate", description: "Language translation", prompt: "Translate this text from [SOURCE LANGUAGE] to [TARGET LANGUAGE]:\n\n[YOUR TEXT]", category: "everyday" },
];

const CATEGORIES = [
  { id: "all", label: "All", icon: Sparkles },
  { id: "writing", label: "Writing", icon: PenTool },
  { id: "social", label: "Social", icon: Globe },
  { id: "learning", label: "Learning", icon: GraduationCap },
  { id: "coding", label: "Coding", icon: Code },
  { id: "business", label: "Business", icon: Briefcase },
  { id: "creative", label: "Creative", icon: Music },
  { id: "everyday", label: "Everyday", icon: Heart },
];

export default function Prompts() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [editingPrompt, setEditingPrompt] = useState<PromptTemplate | null>(null);
  const [editedText, setEditedText] = useState("");
  const [copied, setCopied] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const filteredPrompts = PROMPT_TEMPLATES.filter(prompt => {
    const matchesSearch = prompt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         prompt.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || prompt.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleOpenPrompt = (prompt: PromptTemplate) => {
    setEditingPrompt(prompt);
    setEditedText(prompt.prompt);
  };

  const handleSendPrompt = useCallback(() => {
    if (!editedText.trim() || isSending) return;
    setIsSending(true);
    setEditingPrompt(null);
    sessionStorage.setItem('matrix_prefill_prompt', editedText.trim());
    navigate("/chat");
    setTimeout(() => setIsSending(false), 500);
  }, [editedText, isSending, navigate]);

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(editedText);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryCount = (categoryId: string) => {
    if (categoryId === "all") return PROMPT_TEMPLATES.length;
    return PROMPT_TEMPLATES.filter(p => p.category === categoryId).length;
  };

  return (
    <div className="flex flex-col min-h-screen bg-background pb-16 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border py-3 px-4 md:px-6">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="h-9 w-9">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">Prompt Library</h1>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-6xl mx-auto w-full">
        {/* Search & Categories - Sidebar layout on desktop */}
        <div className="md:flex md:gap-6 p-4 md:p-6">
          {/* Left sidebar - Categories */}
          <div className="md:w-48 flex-shrink-0 mb-4 md:mb-0">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10 rounded-full bg-muted border-0 text-sm"
              />
            </div>

            {/* Categories - horizontal scroll on mobile, vertical on desktop */}
            <div className="overflow-x-auto md:overflow-visible pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
              <div className="flex md:flex-col gap-1.5 min-w-max md:min-w-0">
                {CATEGORIES.map((category) => {
                  const Icon = category.icon;
                  const count = getCategoryCount(category.id);
                  return (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        selectedCategory === category.id
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent"
                      }`}
                    >
                      <Icon size={16} />
                      <span>{category.label}</span>
                      <span className="text-[11px] opacity-60 ml-auto hidden md:inline">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right content - Prompts Grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-muted-foreground">
                {filteredPrompts.length} prompts
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPrompts.map((prompt) => (
                <button
                  key={prompt.id}
                  onClick={() => handleOpenPrompt(prompt)}
                  className="flex items-start gap-3 p-4 rounded-xl bg-background border border-border hover:border-foreground/20 hover:shadow-sm transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground flex-shrink-0 group-hover:text-foreground transition-colors">
                    {prompt.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground mb-0.5 flex items-center gap-2 text-sm">
                      {prompt.title}
                      <Edit3 size={12} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {prompt.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>

            {filteredPrompts.length === 0 && (
              <div className="text-center py-16">
                <Search size={24} className="mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground">No prompts found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit & Send Dialog */}
      <Dialog open={!!editingPrompt} onOpenChange={() => setEditingPrompt(null)}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-lg">
              <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                {editingPrompt?.icon}
              </div>
              {editingPrompt?.title}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Edit the prompt below, then send to Matrix AI
            </p>
            <Textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="min-h-[200px] resize-none text-sm rounded-lg"
              placeholder="Enter your prompt..."
            />
            <p className="text-xs text-muted-foreground">
              Replace the [BRACKETED] parts with your details
            </p>
          </div>

          <DialogFooter className="flex gap-2 sm:gap-2 pt-4">
            <Button variant="outline" size="sm" onClick={handleCopyPrompt} className="gap-1.5">
              {copied ? <Check size={14} /> : <Copy size={14} />}
              Copy
            </Button>
            <Button 
              onClick={handleSendPrompt} 
              size="sm"
              className="gap-1.5 flex-1"
              disabled={isSending}
            >
              <Send size={16} />
              Send to Matrix AI
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <BottomNavBar />
    </div>
  );
}
