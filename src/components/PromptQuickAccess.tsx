import { useState, useMemo, useEffect } from "react";
import { X, Search, Sparkles, BookOpen, Code, FileText, Lightbulb, MessageSquare, Briefcase, Instagram, Twitter, Linkedin, Globe, GraduationCap, PenTool, Heart, Music, Utensils, Dumbbell, Clock } from "lucide-react";
import { Input } from "./ui/input";
import { ScrollArea } from "./ui/scroll-area";
import { Sheet, SheetContent } from "./ui/sheet";
import { supabase } from "@/integrations/supabase/client";

interface PromptTemplate {
  id: string;
  title: string;
  description: string;
  prompt: string;
  category: string;
  icon: React.ReactNode;
}

const DEFAULT_PROMPTS: PromptTemplate[] = [
  // Social Media
  { id: "s1", title: "Instagram Caption", description: "Engaging captions with hashtags", prompt: "Write an engaging Instagram caption with relevant hashtags for: ", category: "Social Media", icon: <Instagram size={18} /> },
  { id: "s2", title: "Twitter/X Thread", description: "Viral thread format", prompt: "Write a compelling Twitter/X thread (5-7 tweets) about: ", category: "Social Media", icon: <Twitter size={18} /> },
  { id: "s3", title: "LinkedIn Post", description: "Professional thought leadership", prompt: "Write a professional LinkedIn post that positions me as a thought leader on: ", category: "Social Media", icon: <Linkedin size={18} /> },
  { id: "s4", title: "TikTok Script", description: "Short-form video script", prompt: "Write a 30-60 second TikTok script with hook, content, and CTA about: ", category: "Social Media", icon: <Music size={18} /> },
  
  // Writing
  { id: "w1", title: "Blog Post", description: "SEO-optimized blog content", prompt: "Write a well-structured, SEO-optimized blog post about: ", category: "Writing", icon: <FileText size={18} /> },
  { id: "w2", title: "Summarize Text", description: "Get key points from long text", prompt: "Provide a clear, concise summary highlighting key points:\n\n", category: "Writing", icon: <FileText size={18} /> },
  { id: "w3", title: "Review My Writing", description: "Grammar and style feedback", prompt: "Review for grammar, clarity, and style. Provide specific suggestions:\n\n", category: "Writing", icon: <MessageSquare size={18} /> },
  { id: "w4", title: "Rewrite in Tone", description: "Change writing tone/style", prompt: "Rewrite the following text in a [professional/casual/humorous/formal] tone:\n\n", category: "Writing", icon: <PenTool size={18} /> },

  // Code
  { id: "c1", title: "Debug My Code", description: "Find and fix code issues", prompt: "Debug this code, explain what's wrong, and provide the fix:\n\n```\n", category: "Code", icon: <Code size={18} /> },
  { id: "c2", title: "Convert Code", description: "Translate between languages", prompt: "Convert this code to [target language]:\n\n```\n", category: "Code", icon: <Code size={18} /> },
  { id: "c3", title: "Explain This Error", description: "Understand error messages", prompt: "Explain this error and how to fix it:\n\n", category: "Code", icon: <Code size={18} /> },
  { id: "c4", title: "Code Review", description: "Get best practice feedback", prompt: "Review this code for best practices, performance, and security:\n\n```\n", category: "Code", icon: <Code size={18} /> },

  // Creative
  { id: "cr1", title: "Brainstorm Ideas", description: "Generate creative ideas", prompt: "Brainstorm 10 creative and unique ideas for: ", category: "Creative", icon: <Sparkles size={18} /> },
  { id: "cr2", title: "Story Starter", description: "Creative writing prompts", prompt: "Write a compelling opening paragraph for a story about: ", category: "Creative", icon: <Heart size={18} /> },

  // Learning
  { id: "l1", title: "Explain Like I'm 5", description: "Simple explanations", prompt: "Explain in very simple terms, as if to a 5-year-old: ", category: "Learning", icon: <Lightbulb size={18} /> },
  { id: "l2", title: "Study Plan", description: "Structured learning schedule", prompt: "Create a comprehensive study plan for learning: ", category: "Learning", icon: <GraduationCap size={18} /> },
  { id: "l3", title: "Quiz Me", description: "Test your knowledge", prompt: "Create a 10-question quiz with answers about: ", category: "Learning", icon: <BookOpen size={18} /> },

  // Business
  { id: "b1", title: "Professional Email", description: "Draft formal emails", prompt: "Write a professional email for: ", category: "Business", icon: <Briefcase size={18} /> },
  { id: "b2", title: "Meeting Agenda", description: "Structure your meetings", prompt: "Create a detailed meeting agenda for a meeting about: ", category: "Business", icon: <Briefcase size={18} /> },
  { id: "b3", title: "SWOT Analysis", description: "Strategic analysis", prompt: "Perform a detailed SWOT analysis for: ", category: "Business", icon: <Globe size={18} /> },

  // Lifestyle
  { id: "lf1", title: "Meal Plan", description: "Weekly meal planning", prompt: "Create a healthy weekly meal plan for someone who: ", category: "Lifestyle", icon: <Utensils size={18} /> },
  { id: "lf2", title: "Workout Plan", description: "Custom fitness routine", prompt: "Create a workout plan for someone who wants to: ", category: "Lifestyle", icon: <Dumbbell size={18} /> },
];

const CATEGORIES = ["All", "Social Media", "Writing", "Code", "Creative", "Learning", "Business", "Lifestyle"];

const categoryIcons: Record<string, React.ReactNode> = {
  "All": <Sparkles size={14} />,
  "Social Media": <Instagram size={14} />,
  "Writing": <FileText size={14} />,
  "Code": <Code size={14} />,
  "Creative": <Heart size={14} />,
  "Learning": <GraduationCap size={14} />,
  "Business": <Briefcase size={14} />,
  "Lifestyle": <Dumbbell size={14} />,
};

interface PromptQuickAccessProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (prompt: string) => void;
}

export const PromptQuickAccess = ({ isOpen, onClose, onSelectPrompt }: PromptQuickAccessProps) => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [dbTemplates, setDbTemplates] = useState<PromptTemplate[]>([]);
  const [recentPrompts, setRecentPrompts] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadDbTemplates();
      const saved = localStorage.getItem('matrix_recent_prompts');
      if (saved) try { setRecentPrompts(JSON.parse(saved)); } catch {}
    }
  }, [isOpen]);

  const loadDbTemplates = async () => {
    try {
      const { data } = await supabase
        .from('conversation_templates')
        .select('*')
        .eq('is_public', true)
        .order('usage_count', { ascending: false })
        .limit(20);

      if (data) {
        setDbTemplates(data.map(t => ({
          id: t.id,
          title: t.title,
          description: t.description || "",
          prompt: t.system_prompt,
          category: t.category || "Other",
          icon: <Sparkles size={18} />,
        })));
      }
    } catch {}
  };

  const allPrompts = useMemo(() => [...DEFAULT_PROMPTS, ...dbTemplates], [dbTemplates]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allPrompts.length };
    allPrompts.forEach(p => { counts[p.category] = (counts[p.category] || 0) + 1; });
    return counts;
  }, [allPrompts]);

  const filtered = useMemo(() => {
    let results = allPrompts;
    if (activeCategory !== "All") {
      results = results.filter(p => p.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    }
    return results;
  }, [allPrompts, search, activeCategory]);

  const handleSelect = (prompt: PromptTemplate) => {
    // Save to recent
    const updated = [prompt.id, ...recentPrompts.filter(id => id !== prompt.id)].slice(0, 5);
    setRecentPrompts(updated);
    localStorage.setItem('matrix_recent_prompts', JSON.stringify(updated));
    
    onSelectPrompt(prompt.prompt);
  };

  const recentItems = useMemo(() => {
    return recentPrompts
      .map(id => allPrompts.find(p => p.id === id))
      .filter(Boolean) as PromptTemplate[];
  }, [recentPrompts, allPrompts]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-8 pt-3 max-h-[85vh]">
        <div className="flex justify-center mb-3">
          <div className="w-10 h-1 bg-muted-foreground/20 rounded-full" />
        </div>

        <div className="px-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Prompt Library</h2>
              <p className="text-xs text-muted-foreground">{allPrompts.length} prompts available</p>
            </div>
            <button onClick={onClose} className="h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:bg-accent">
              <X size={18} />
            </button>
          </div>
          
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search prompts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-sm rounded-full bg-secondary border-0 focus-visible:ring-1"
            />
          </div>
        </div>

        {/* Category chips with icons and counts */}
        <div className="flex gap-2 px-5 mb-4 overflow-x-auto scrollbar-none">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-foreground text-background'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {categoryIcons[cat]}
              {cat}
              <span className={`text-[10px] ${activeCategory === cat ? 'text-background/60' : 'text-muted-foreground/50'}`}>
                {categoryCounts[cat] || 0}
              </span>
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1 max-h-[55vh]">
          <div className="px-3 space-y-1">
            {/* Recently Used */}
            {!search.trim() && activeCategory === "All" && recentItems.length > 0 && (
              <div className="mb-3">
                <div className="flex items-center gap-2 px-4 pb-2">
                  <Clock size={12} className="text-muted-foreground" />
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Recently Used</span>
                </div>
                {recentItems.map(prompt => (
                  <PromptRow key={`recent-${prompt.id}`} prompt={prompt} onSelect={handleSelect} />
                ))}
                <div className="h-px bg-border mx-4 my-3" />
              </div>
            )}

            {filtered.map(prompt => (
              <PromptRow key={prompt.id} prompt={prompt} onSelect={handleSelect} />
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-10">
                <p className="text-sm text-muted-foreground">No prompts found</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

function PromptRow({ prompt, onSelect }: { prompt: PromptTemplate; onSelect: (p: PromptTemplate) => void }) {
  return (
    <button
      onClick={() => onSelect(prompt)}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-accent/50 active:bg-accent active:scale-[0.98] transition-all text-left"
    >
      <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
        {prompt.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{prompt.title}</p>
        <p className="text-xs text-muted-foreground truncate">{prompt.description}</p>
      </div>
      <span className="text-[10px] text-muted-foreground/60 px-2 py-0.5 bg-secondary rounded-full flex-shrink-0">
        {prompt.category}
      </span>
    </button>
  );
}
