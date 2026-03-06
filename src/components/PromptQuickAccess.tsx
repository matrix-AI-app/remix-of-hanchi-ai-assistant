import { useState, useMemo, useEffect } from "react";
import { X, Search, Sparkles, BookOpen, Code, FileText, Lightbulb, MessageSquare, Briefcase } from "lucide-react";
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
  { id: "1", title: "Explain like I'm 5", description: "Simple explanation of complex topics", prompt: "Explain the following concept in very simple terms, as if you were explaining to a 5-year-old: ", category: "Learning", icon: <Lightbulb size={18} /> },
  { id: "2", title: "Debug my code", description: "Find and fix issues in code", prompt: "Please debug the following code, explain what's wrong, and provide the fixed version:\n\n```\n", category: "Code", icon: <Code size={18} /> },
  { id: "3", title: "Write a blog post", description: "Create engaging blog content", prompt: "Write a well-structured, engaging blog post about: ", category: "Writing", icon: <FileText size={18} /> },
  { id: "4", title: "Summarize text", description: "Get key points from long text", prompt: "Please provide a clear, concise summary of the following text, highlighting the key points:\n\n", category: "Writing", icon: <FileText size={18} /> },
  { id: "5", title: "Brainstorm ideas", description: "Generate creative ideas", prompt: "Help me brainstorm 10 creative and unique ideas for: ", category: "Creative", icon: <Sparkles size={18} /> },
  { id: "6", title: "Write a professional email", description: "Draft formal emails", prompt: "Write a professional email for the following purpose: ", category: "Business", icon: <Briefcase size={18} /> },
  { id: "7", title: "Create a study plan", description: "Structured learning schedule", prompt: "Create a comprehensive study plan for learning: ", category: "Learning", icon: <BookOpen size={18} /> },
  { id: "8", title: "Review my writing", description: "Get feedback on text", prompt: "Please review the following text for grammar, clarity, and style. Provide specific suggestions for improvement:\n\n", category: "Writing", icon: <MessageSquare size={18} /> },
  { id: "9", title: "Convert code", description: "Translate between languages", prompt: "Convert the following code to [target language]:\n\n```\n", category: "Code", icon: <Code size={18} /> },
  { id: "10", title: "Create a to-do list", description: "Break down tasks", prompt: "Help me create a detailed, prioritized to-do list for: ", category: "Business", icon: <Briefcase size={18} /> },
  { id: "11", title: "Write social media post", description: "Engaging social content", prompt: "Write an engaging social media post about: ", category: "Creative", icon: <Sparkles size={18} /> },
  { id: "12", title: "Explain this error", description: "Understand error messages", prompt: "Explain the following error message and how to fix it:\n\n", category: "Code", icon: <Code size={18} /> },
];

const CATEGORIES = ["All", "Writing", "Code", "Creative", "Learning", "Business"];

interface PromptQuickAccessProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (prompt: string) => void;
}

export const PromptQuickAccess = ({ isOpen, onClose, onSelectPrompt }: PromptQuickAccessProps) => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [dbTemplates, setDbTemplates] = useState<PromptTemplate[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadDbTemplates();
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

  const filtered = useMemo(() => {
    let results = allPrompts;
    if (activeCategory !== "All") {
      results = results.filter(p => p.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    return results;
  }, [allPrompts, search, activeCategory]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="rounded-t-3xl px-0 pb-8 pt-3 max-h-[85vh]">
        <div className="flex justify-center mb-3">
          <div className="w-10 h-1 bg-muted-foreground/20 rounded-full" />
        </div>

        <div className="px-5 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-foreground">Prompt Library</h2>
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

        {/* Category chips */}
        <div className="flex gap-2 px-5 mb-4 overflow-x-auto scrollbar-none">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-foreground text-background'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <ScrollArea className="flex-1 max-h-[55vh]">
          <div className="px-3 space-y-1">
            {filtered.map(prompt => (
              <button
                key={prompt.id}
                onClick={() => onSelectPrompt(prompt.prompt)}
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
