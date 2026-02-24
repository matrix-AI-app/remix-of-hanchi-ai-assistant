import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BottomNavBar } from "@/components/BottomNavBar";
import {
  ArrowLeft, ArrowRight, MessageSquare, Image as ImageIcon, Mic,
  Globe, Brain, Sparkles, BookOpen, Code, Calculator,
  Mail, FileText, Languages, Lightbulb, Music, PenTool, Play,
  Zap
} from "lucide-react";

interface FeatureDemo {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  category: string;
  examplePrompt: string;
}

const FEATURE_DEMOS: FeatureDemo[] = [
  { id: "chat", icon: <MessageSquare size={22} />, title: "Smart Conversations", description: "Ask anything and get thoughtful, context-aware responses", category: "core", examplePrompt: "Explain quantum computing like I'm a beginner" },
  { id: "think", icon: <Brain size={22} />, title: "Think Mode", description: "Enable deep analysis for complex questions", category: "core", examplePrompt: "What are the economic implications of global AI adoption? Think deeply about this." },
  { id: "image", icon: <ImageIcon size={22} />, title: "Image Generation", description: "Create stunning images from text with multiple artistic styles", category: "creative", examplePrompt: "Create a vibrant image of a futuristic cityscape at sunset" },
  { id: "voice", icon: <Mic size={22} />, title: "Voice Translation", description: "Real-time voice-to-voice translation between languages", category: "language", examplePrompt: "Translate 'How are you doing today?' to French and speak it" },
  { id: "search", icon: <Globe size={22} />, title: "Web Search", description: "Search the internet for real-time news, facts, and information", category: "core", examplePrompt: "What are the latest developments in AI technology?" },
  { id: "essay", icon: <PenTool size={22} />, title: "Essay Writing", description: "Natural, human-sounding essays that pass any AI detector", category: "writing", examplePrompt: "Write an essay on 'The Role of Youth in Nation Building'" },
  { id: "email", icon: <Mail size={22} />, title: "Email Drafting", description: "Professional emails for job applications and business", category: "writing", examplePrompt: "Write a professional email applying for an internship at a tech company" },
  { id: "code", icon: <Code size={22} />, title: "Code Helper", description: "Write, debug, and explain code in any programming language", category: "tech", examplePrompt: "Write a Python function to validate email addresses" },
  { id: "math", icon: <Calculator size={22} />, title: "Math Solver", description: "Step-by-step solutions for any math problem", category: "learning", examplePrompt: "Solve: If 2x + 3y = 12 and x - y = 1, find x and y" },
  { id: "study", icon: <BookOpen size={22} />, title: "Study Prep", description: "Practice questions, explanations, and study notes", category: "learning", examplePrompt: "Give me 5 practice questions on photosynthesis with explanations" },
  { id: "translate", icon: <Languages size={22} />, title: "Translation", description: "Translate text between multiple languages instantly", category: "language", examplePrompt: "Translate this to Spanish: 'The situation is getting difficult'" },
  { id: "summary", icon: <FileText size={22} />, title: "Summarization", description: "Get key points from long texts quickly", category: "productivity", examplePrompt: "Summarize the key points of this article in bullet points" },
  { id: "brainstorm", icon: <Lightbulb size={22} />, title: "Brainstorming", description: "Generate creative ideas for business and projects", category: "creative", examplePrompt: "Give me 10 side hustle ideas I can start with minimal investment" },
  { id: "lyrics", icon: <Music size={22} />, title: "Song Lyrics", description: "Write lyrics for any music genre", category: "creative", examplePrompt: "Write song lyrics about love and city nightlife" },
];

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "core", label: "Core" },
  { id: "creative", label: "Creative" },
  { id: "writing", label: "Writing" },
  { id: "learning", label: "Learning" },
  { id: "language", label: "Language" },
  { id: "tech", label: "Tech" },
  { id: "productivity", label: "Productivity" },
];

export default function Discover() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const filteredFeatures = selectedCategory === "all"
    ? FEATURE_DEMOS
    : FEATURE_DEMOS.filter(f => f.category === selectedCategory);

  const handleTryFeature = (feature: FeatureDemo) => {
    navigate("/chat", { state: { prefillPrompt: feature.examplePrompt } });
  };

  return (
    <div className="flex flex-col min-h-screen bg-background pb-16 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/chat")}
            className="h-9 w-9"
          >
            <ArrowLeft size={18} />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Discover</h1>
        </div>
      </div>

      <div className="flex-1 p-4 max-w-4xl mx-auto w-full">
        {/* Hero */}
        <div className="text-center py-8 mb-4">
          <h2 className="text-2xl md:text-3xl font-semibold mb-2">
            What can Matrix AI do for you?
          </h2>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            From writing essays to creating images, translating languages to solving math — 
            discover all the ways Matrix AI can help you.
          </p>
        </div>

        {/* Category Filter */}
        <div className="mb-6 overflow-x-auto pb-2 -mx-4 px-4">
          <div className="flex gap-1.5 min-w-max">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selectedCategory === category.id
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredFeatures.map((feature) => (
            <div
              key={feature.id}
              className="group p-4 rounded-lg bg-background border border-border hover:bg-secondary transition-colors"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                  {feature.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm mb-0.5">{feature.title}</h3>
                  <p className="text-xs text-muted-foreground">{feature.description}</p>
                </div>
              </div>
              
              <div className="p-2.5 rounded-md bg-secondary mb-3">
                <p className="text-[10px] text-muted-foreground mb-0.5">Try this:</p>
                <p className="text-xs italic line-clamp-2">"{feature.examplePrompt}"</p>
              </div>

              <Button
                onClick={() => handleTryFeature(feature)}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                <Play size={12} className="mr-1.5" />
                Try it now
                <ArrowRight size={12} className="ml-auto" />
              </Button>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-8 p-5 rounded-lg bg-secondary border border-border text-center">
          <Zap size={24} className="mx-auto mb-2 text-muted-foreground" />
          <h3 className="text-sm font-semibold mb-1">Ready to explore?</h3>
          <p className="text-xs text-muted-foreground mb-3">
            All features are completely free. No limits, no premium tiers.
          </p>
          <Button onClick={() => navigate("/chat")} size="sm" className="rounded-full">
            Start chatting with Matrix AI
            <ArrowRight size={14} className="ml-1.5" />
          </Button>
        </div>
      </div>
      <BottomNavBar />
    </div>
  );
}
