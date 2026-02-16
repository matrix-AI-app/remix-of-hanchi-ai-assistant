import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, BookOpen, Sparkles, Copy, Download, RefreshCw, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { MarkdownMessage } from "@/components/MarkdownMessage";

const genres = [
  { value: "fantasy", label: "Fantasy", emoji: "🧙" },
  { value: "sci-fi", label: "Sci-Fi", emoji: "🚀" },
  { value: "romance", label: "Romance", emoji: "💕" },
  { value: "mystery", label: "Mystery", emoji: "🔍" },
  { value: "horror", label: "Horror", emoji: "👻" },
  { value: "adventure", label: "Adventure", emoji: "⚔️" },
  { value: "drama", label: "Drama", emoji: "🎭" },
  { value: "comedy", label: "Comedy", emoji: "😂" },
];

const lengths = [
  { value: "short", label: "Short", desc: "~500 words" },
  { value: "medium", label: "Medium", desc: "~1000 words" },
  { value: "long", label: "Long", desc: "~2000 words" },
];

const tones = [
  { value: "serious", label: "Serious" },
  { value: "light-hearted", label: "Light-hearted" },
  { value: "dark", label: "Dark" },
  { value: "humorous", label: "Humorous" },
  { value: "inspirational", label: "Inspirational" },
];

export default function StoryStudio() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [genre, setGenre] = useState("fantasy");
  const [length, setLength] = useState("medium");
  const [tone, setTone] = useState("serious");
  const [theme, setTheme] = useState("");
  const [characters, setCharacters] = useState("2");
  const [setting, setSetting] = useState("");
  const [story, setStory] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!theme.trim()) {
      toast({ title: "Please enter a theme or topic", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    setStory("");

    try {
      const prompt = `Write a ${length} ${genre} story with a ${tone} tone.
Theme/Topic: ${theme}
Number of main characters: ${characters}
${setting ? `Setting: ${setting}` : ""}

Requirements:
- Create vivid, engaging narrative with strong character development
- Use descriptive language and sensory details
- Include natural dialogue
- Structure with proper pacing
- Make it approximately ${length === "short" ? "500" : length === "medium" ? "1000" : "2000"} words
- Give the story a compelling title
- Format with proper markdown (## for title, paragraphs, etc.)`;

      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
      
      const response = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: prompt }],
          language: "en",
          model: "gemini-flash",
          tone: "default",
        }),
      });

      if (!response.ok) throw new Error("Failed to generate story");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let storyContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                storyContent += content;
                setStory(storyContent);
              }
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      console.error("Story generation error:", error);
      toast({
        title: "Failed to generate story",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(story);
    setCopied(true);
    toast({ title: "Story copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([story], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `matrix-story-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Story downloaded" });
  };

  return (
    <motion.div
      className="min-h-screen bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-4 md:px-6 border-b border-border/40 bg-background/95 backdrop-blur-xl sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="rounded-lg h-9 w-9">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <BookOpen size={16} className="text-primary" />
            </div>
            <span className="font-semibold text-foreground">Story Studio</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8">
        <div className="grid lg:grid-cols-[360px_1fr] gap-8">
          {/* Controls Panel */}
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-foreground mb-1">Create Your Story</h2>
              <p className="text-sm text-muted-foreground">Configure your story and let AI craft it for you</p>
            </div>

            {/* Genre */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Genre</label>
              <div className="grid grid-cols-4 gap-2">
                {genres.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => setGenre(g.value)}
                    className={`p-2.5 rounded-xl text-center transition-all border ${
                      genre === g.value
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-card border-border/50 text-muted-foreground hover:border-border"
                    }`}
                  >
                    <span className="text-lg block">{g.emoji}</span>
                    <span className="text-[10px] font-medium">{g.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Theme */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Theme / Topic</label>
              <input
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="e.g., A lost artifact with hidden powers"
                className="w-full h-11 px-4 bg-muted/50 rounded-xl border border-border/50 focus:border-primary focus:outline-none text-foreground text-sm"
              />
            </div>

            {/* Setting */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Setting (optional)</label>
              <input
                value={setting}
                onChange={(e) => setSetting(e.target.value)}
                placeholder="e.g., Futuristic underwater city"
                className="w-full h-11 px-4 bg-muted/50 rounded-xl border border-border/50 focus:border-primary focus:outline-none text-foreground text-sm"
              />
            </div>

            {/* Length */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Length</label>
              <div className="grid grid-cols-3 gap-2">
                {lengths.map((l) => (
                  <button
                    key={l.value}
                    onClick={() => setLength(l.value)}
                    className={`p-2.5 rounded-xl text-center transition-all border ${
                      length === l.value
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-card border-border/50 text-muted-foreground hover:border-border"
                    }`}
                  >
                    <span className="text-xs font-semibold block">{l.label}</span>
                    <span className="text-[10px]">{l.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Characters */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Main Characters</label>
              <select
                value={characters}
                onChange={(e) => setCharacters(e.target.value)}
                className="w-full h-11 px-4 bg-muted/50 rounded-xl border border-border/50 focus:border-primary focus:outline-none text-foreground text-sm"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} character{n > 1 ? "s" : ""}</option>
                ))}
              </select>
            </div>

            {/* Tone */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Tone</label>
              <div className="flex flex-wrap gap-2">
                {tones.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTone(t.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                      tone === t.value
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-card border-border/50 text-muted-foreground hover:border-border"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !theme.trim()}
              className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/20 text-base"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={20} className="animate-spin mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={20} className="mr-2" />
                  Generate Story
                </>
              )}
            </Button>
          </div>

          {/* Story Output */}
          <div className="min-h-[400px]">
            <AnimatePresence mode="wait">
              {story ? (
                <motion.div
                  key="story"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      ~{story.split(/\s+/).length} words
                    </span>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-lg gap-1.5 text-xs">
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? "Copied" : "Copy"}
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleDownload} className="rounded-lg gap-1.5 text-xs">
                        <Download size={14} /> Download
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleGenerate} disabled={isGenerating} className="rounded-lg gap-1.5 text-xs">
                        <RefreshCw size={14} className={isGenerating ? "animate-spin" : ""} /> Regenerate
                      </Button>
                    </div>
                  </div>

                  {/* Story Content */}
                  <div className="bg-card rounded-2xl border border-border/50 p-6 md:p-8 shadow-sm">
                    <div className="prose prose-sm max-w-none dark:prose-invert" style={{ lineHeight: 1.8, fontSize: "16px" }}>
                      <MarkdownMessage content={story} />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center py-20"
                >
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                    <BookOpen size={28} className="text-primary" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-2">Your story awaits</h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Choose a genre, enter a theme, and let Matrix AI craft a unique story for you.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </motion.div>
  );
}
