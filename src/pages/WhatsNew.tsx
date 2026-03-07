import { ArrowLeft, Sparkles, Zap, Image, Brain, Globe, Shield, Sticker, BookOpen, FolderHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const updates = [
  {
    version: "3.0",
    date: "March 2026",
    icon: <Sticker size={20} />,
    title: "Sticker Studio",
    description: "Create WhatsApp-style stickers with AI. Choose from 6 style presets — Emoji, Chibi, Meme, Cartoon, Realistic, and Pixel Art.",
  },
  {
    version: "2.8",
    date: "March 2026",
    icon: <FolderHeart size={20} />,
    title: "Collections",
    description: "Save your favorite messages, images, and prompts into named collections. Organize your best AI interactions.",
  },
  {
    version: "2.7",
    date: "March 2026",
    icon: <BookOpen size={20} />,
    title: "Prompt Library v2",
    description: "Redesigned prompt library with social media templates, real platform icons, recently used section, and 24+ built-in prompts.",
  },
  {
    version: "2.5",
    date: "March 2026",
    icon: <Sparkles size={20} />,
    title: "Keyboard Shortcuts",
    description: "Power user shortcuts: Ctrl+K for search, Ctrl+N for new chat, / to focus the input. Work faster than ever.",
  },
  {
    version: "2.4",
    date: "March 2026",
    icon: <Zap size={20} />,
    title: "Faster Image Generation",
    description: "Image generation is now 10x faster using Gemini Flash. Create images in seconds, not minutes.",
  },
  {
    version: "2.3",
    date: "March 2026",
    icon: <Image size={20} />,
    title: "Image Gallery",
    description: "View all your generated images in one place. Filter by style, download, or delete with a tap.",
  },
  {
    version: "2.2",
    date: "February 2026",
    icon: <Brain size={20} />,
    title: "Deep Research Mode",
    description: "Enable comprehensive analysis for complex topics. Get detailed, well-sourced answers.",
  },
  {
    version: "2.1",
    date: "February 2026",
    icon: <Globe size={20} />,
    title: "Web Search Integration",
    description: "Toggle web search to get current, real-time information in your conversations.",
  },
  {
    version: "2.0",
    date: "January 2026",
    icon: <Shield size={20} />,
    title: "Material Design 3 Redesign",
    description: "Complete UI overhaul with Android-native Material Design 3 styling. Faster, cleaner, more intuitive.",
  },
];

export default function WhatsNew() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 flex items-center gap-3 px-4 border-b border-border">
        <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="rounded-full h-10 w-10">
          <ArrowLeft size={20} />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">What's New</h1>
      </header>

      <div className="max-w-2xl mx-auto p-6 space-y-6">
        {updates.map((update, i) => (
          <div key={i} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0">
                {update.icon}
              </div>
              {i < updates.length - 1 && <div className="w-px flex-1 bg-border mt-2" />}
            </div>
            <div className="pb-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">v{update.version}</span>
                <span className="text-xs text-muted-foreground">{update.date}</span>
              </div>
              <h3 className="text-base font-semibold text-foreground mb-1">{update.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{update.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
