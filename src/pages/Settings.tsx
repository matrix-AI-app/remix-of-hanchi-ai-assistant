import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, Brain, Globe, Moon, Sun, Volume2, 
  Trash2, Check, Sparkles, PenTool, Mic, Bell,
  Shield, HelpCircle, ExternalLink, Download, Palette,
  MessageSquare, Code, Zap, Eye, Database, Key, Plus,
  ChevronRight
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { 
  SettingsSection, 
  SettingsToggle, 
  ModelPreferenceSelector,
  WritingStyleSelector 
} from "@/components/settings";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { code: "en", name: "English (Nigeria)", flag: "NG" },
  { code: "en-us", name: "English (US)", flag: "US" },
  { code: "ha", name: "Hausa", flag: "HA" },
  { code: "pidgin", name: "Pidgin", flag: "PG" },
];

interface SettingsGroup {
  id: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  color: string;
}

const settingsGroups: SettingsGroup[] = [
  { id: "appearance", icon: <Palette size={20} />, label: "Appearance", description: "Theme, font size, display", color: "bg-primary/10 text-primary" },
  { id: "language", icon: <Globe size={20} />, label: "Language", description: "Preferred language", color: "bg-accent text-accent-foreground" },
  { id: "ai-model", icon: <Sparkles size={20} />, label: "AI Model", description: "Default model & tone", color: "bg-primary/10 text-primary" },
  { id: "ai-features", icon: <Zap size={20} />, label: "AI Features", description: "Voice, search, image gen", color: "bg-accent text-accent-foreground" },
  { id: "chat", icon: <MessageSquare size={20} />, label: "Chat Display", description: "Density, markdown, code", color: "bg-primary/10 text-primary" },
  { id: "learning", icon: <Brain size={20} />, label: "Learning", description: "Study mode & goals", color: "bg-accent text-accent-foreground" },
  { id: "notifications", icon: <Bell size={20} />, label: "Notifications", description: "Push notifications", color: "bg-primary/10 text-primary" },
  { id: "memory", icon: <Database size={20} />, label: "Memory", description: "What Matrix AI remembers", color: "bg-accent text-accent-foreground" },
  { id: "privacy", icon: <Shield size={20} />, label: "Privacy & Data", description: "Export, delete data", color: "bg-primary/10 text-primary" },
];

export default function Settings() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [userId, setUserId] = useState<string | null>(null);
  const [memories, setMemories] = useState<any[]>([]);
  const [currentLang, setCurrentLang] = useState(LANGUAGES[0]);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [preferences, setPreferences] = useState({
    voice_enabled: true,
    study_mode: false,
    default_model: "gemini-flash",
    writing_style: "default",
    notifications_enabled: true,
    message_density: "comfortable",
    code_theme: "dark",
    markdown_enabled: true,
    web_search_enabled: true,
    image_generation_enabled: true,
    voice_input_enabled: true,
    font_size: 14,
    auto_save: true,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) { navigate("/auth"); return; }
      setUserId(session.user.id);
      loadUserData(session.user.id);
    });
  }, [navigate]);

  const loadUserData = async (uid: string) => {
    try {
      const { data: prefs } = await supabase.from("user_preferences").select("*").eq("user_id", uid).single();
      if (prefs) {
        setPreferences(prev => ({ ...prev, voice_enabled: prefs.voice_enabled ?? true, study_mode: prefs.study_mode ?? false }));
        const lang = LANGUAGES.find((l) => l.code === prefs.preferred_language);
        if (lang) setCurrentLang(lang);
      }
      const { data: mems } = await supabase.from("user_memory").select("*").eq("user_id", uid).order("created_at", { ascending: false });
      setMemories(mems || []);
    } catch (error) {
      console.error("Error loading user data:", error);
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (key: string, value: boolean | string | number) => {
    if (!userId) return;
    setPreferences((prev) => ({ ...prev, [key]: value }));
    const dbKeys = ["voice_enabled", "study_mode"];
    if (dbKeys.includes(key)) {
      try {
        await supabase.from("user_preferences").upsert({ user_id: userId, [key]: value });
      } catch {
        toast({ title: "Error", description: "Failed to save.", variant: "destructive" });
      }
    }
    toast({ title: "Updated" });
  };

  const updateLanguage = async (lang: (typeof LANGUAGES)[0]) => {
    if (!userId) return;
    setCurrentLang(lang);
    try {
      await supabase.from("user_preferences").upsert({ user_id: userId, preferred_language: lang.code });
      toast({ title: "Language updated" });
    } catch {}
  };

  const deleteMemory = async (memoryId: string) => {
    try {
      const { error } = await supabase.from("user_memory").delete().eq("id", memoryId);
      if (error) throw error;
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
      toast({ title: "Memory deleted" });
    } catch { toast({ title: "Error", variant: "destructive" }); }
  };

  const clearAllMemories = async () => {
    if (!userId) return;
    try {
      const { error } = await supabase.from("user_memory").delete().eq("user_id", userId);
      if (error) throw error;
      setMemories([]);
      toast({ title: "All memories cleared" });
    } catch { toast({ title: "Error", variant: "destructive" }); }
  };

  const exportData = () => {
    const data = { preferences, memories, exportDate: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'matrix-ai-data-export.json'; a.click();
    toast({ title: "Data exported" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground/20" />
      </div>
    );
  }

  // If a group is selected, render the sub-page
  if (activeGroup) {
    return (
      <div className="flex flex-col min-h-screen bg-background pearl-shell">
        <div className="sticky top-0 z-10 bg-background/40 backdrop-blur-xl border-b border-foreground/5 px-4 py-3">
          <div className="max-w-2xl mx-auto flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setActiveGroup(null)} className="h-10 w-10 rounded-full active:bg-accent">
              <ArrowLeft size={20} />
            </Button>
            <h1 className="text-lg font-medium text-foreground">
              {settingsGroups.find(g => g.id === activeGroup)?.label}
            </h1>
          </div>
        </div>
        <div className="flex-1 p-4 max-w-2xl mx-auto w-full space-y-4 pb-8">
          {activeGroup === "appearance" && (
            <>
              <div className="flex items-center justify-between p-4 rounded-3xl glass-surface">
                <div className="flex items-center gap-3">
                  {theme === 'dark' ? <Moon size={20} className="text-violet-400" /> : <Sun size={20} className="text-amber-500" />}
                  <div>
                    <p className="text-sm font-medium">Dark Mode</p>
                    <p className="text-xs text-muted-foreground">Switch theme</p>
                  </div>
                </div>
                <Switch checked={theme === 'dark'} onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} />
              </div>
              <div className="p-4 rounded-3xl glass-surface">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <Eye size={20} className="text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Font Size</p>
                      <p className="text-xs text-muted-foreground">{preferences.font_size}px</p>
                    </div>
                  </div>
                </div>
                <Slider value={[preferences.font_size]} onValueChange={([v]) => updatePreference("font_size", v)} min={12} max={20} step={1} className="w-full" />
              </div>
            </>
          )}

          {activeGroup === "language" && (
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGES.map((lang) => (
                <button key={lang.code} onClick={() => updateLanguage(lang)}
                  className={cn("flex items-center justify-between p-4 rounded-2xl border transition-colors text-sm active:scale-[0.98]",
                    currentLang.code === lang.code ? "border-primary/30 bg-primary/5" : "border-border bg-secondary hover:bg-accent"
                  )}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold bg-accent px-2 py-0.5 rounded">{lang.flag}</span>
                    <span className="font-medium text-xs">{lang.name}</span>
                  </div>
                  {currentLang.code === lang.code && <Check size={16} className="text-primary" />}
                </button>
              ))}
            </div>
          )}

          {activeGroup === "ai-model" && (
            <>
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">Choose your preferred AI model</p>
                <ModelPreferenceSelector value={preferences.default_model} onChange={(v) => updatePreference("default_model", v)} />
              </div>
              <div className="space-y-3 mt-6">
                <p className="text-xs text-muted-foreground">Set default writing tone</p>
                <WritingStyleSelector value={preferences.writing_style} onChange={(v) => updatePreference("writing_style", v)} />
              </div>
            </>
          )}

          {activeGroup === "ai-features" && (
            <div className="space-y-1 glass-surface rounded-3xl p-2">
              <SettingsToggle icon={Mic} label="Voice Input" description="Enable speech-to-text" checked={preferences.voice_input_enabled} onChange={(v) => updatePreference("voice_input_enabled", v)} />
              <SettingsToggle icon={Volume2} label="Voice Output" description="Enable text-to-speech" checked={preferences.voice_enabled} onChange={(v) => updatePreference("voice_enabled", v)} />
              <SettingsToggle icon={Globe} label="Web Search" description="Search for current info" checked={preferences.web_search_enabled} onChange={(v) => updatePreference("web_search_enabled", v)} />
              <SettingsToggle icon={Sparkles} label="Image Generation" description="Generate images from text" checked={preferences.image_generation_enabled} onChange={(v) => updatePreference("image_generation_enabled", v)} />
            </div>
          )}

          {activeGroup === "chat" && (
            <>
              <div className="glass-surface rounded-3xl p-2">
                <SettingsToggle icon={Code} label="Markdown Rendering" description="Format code and text" checked={preferences.markdown_enabled} onChange={(v) => updatePreference("markdown_enabled", v)} />
              </div>
              <div className="p-4 rounded-3xl glass-surface mt-3">
                <p className="text-xs text-muted-foreground mb-3">Message Density</p>
                <div className="grid grid-cols-3 gap-2">
                  {['compact', 'comfortable', 'spacious'].map((density) => (
                    <button key={density} onClick={() => updatePreference("message_density", density)}
                      className={cn("p-3 rounded-2xl text-xs font-medium capitalize transition-colors active:scale-[0.98]",
                        preferences.message_density === density ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground"
                      )}>
                      {density}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeGroup === "learning" && (
            <div className="glass-surface rounded-3xl p-2">
              <SettingsToggle icon={Brain} label="Study Mode" description="Enhanced learning features" checked={preferences.study_mode} onChange={(v) => updatePreference("study_mode", v)} />
            </div>
          )}

          {activeGroup === "notifications" && (
            <div className="glass-surface rounded-3xl p-2">
              <SettingsToggle icon={Bell} label="Push Notifications" description="Get notified about updates" checked={preferences.notifications_enabled} onChange={(v) => updatePreference("notifications_enabled", v)} />
            </div>
          )}

          {activeGroup === "memory" && (
            <>
              <p className="text-xs text-muted-foreground">Matrix AI remembers these facts to personalize responses.</p>
              <AddMemoryButton userId={userId} onMemoryAdded={(mem) => setMemories(prev => [mem, ...prev])} />
              {memories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Brain className="mx-auto mb-2 opacity-50" size={32} />
                  <p className="text-sm font-medium">No memories yet</p>
                  <p className="text-xs">Chat with Matrix AI or add memories manually</p>
                </div>
              ) : (
                <>
                  <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {memories.map((memory) => (
                      <div key={memory.id} className="flex items-start justify-between p-3.5 rounded-3xl glass-surface">
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] bg-accent text-muted-foreground px-2 py-0.5 rounded-full font-medium">{memory.category}</span>
                          <p className="text-sm font-medium mt-1.5">{memory.memory_key}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{memory.memory_value}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => deleteMemory(memory.id)} className="flex-shrink-0 h-8 w-8 rounded-full text-destructive hover:bg-destructive/10">
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" size="sm" className="w-full text-destructive border-destructive/30 hover:bg-destructive/10 rounded-full mt-3" onClick={clearAllMemories}>
                    <Trash2 size={14} className="mr-2" /> Clear All Memories
                  </Button>
                </>
              )}
            </>
          )}

          {activeGroup === "privacy" && (
            <div className="space-y-2">
              <button onClick={exportData}
                className="w-full flex items-center justify-between p-4 rounded-3xl glass-surface hover:bg-accent transition-colors active:scale-[0.98]">
                <div className="flex items-center gap-3">
                  <Download size={18} className="text-emerald-500" />
                  <span className="text-sm font-medium">Export My Data</span>
                </div>
                <ExternalLink size={14} className="text-muted-foreground" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-3xl glass-surface hover:bg-accent transition-colors active:scale-[0.98]">
                <div className="flex items-center gap-3">
                  <Trash2 size={18} className="text-destructive" />
                  <span className="text-sm font-medium">Delete All Conversations</span>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main settings list
  return (
    <div className="flex flex-col min-h-screen bg-background pearl-shell">
      <div className="sticky top-0 z-10 bg-background/40 backdrop-blur-xl border-b border-foreground/5 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/chat")} className="h-10 w-10 rounded-full active:bg-accent">
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-lg font-medium text-foreground">Settings</h1>
        </div>
      </div>

      <div className="flex-1 p-4 max-w-2xl mx-auto w-full space-y-2 pb-8">
        {settingsGroups.map((group) => (
          <button key={group.id} onClick={() => setActiveGroup(group.id)}
            className="w-full flex items-center gap-4 p-4 rounded-3xl glass-surface hover:bg-accent transition-all active:scale-[0.98] text-left">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", group.color)}>
              {group.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{group.label}</p>
              <p className="text-xs text-muted-foreground">{group.description}</p>
            </div>
            <ChevronRight size={18} className="text-muted-foreground flex-shrink-0" />
          </button>
        ))}

        <div className="pt-4">
          <button onClick={() => navigate("/help")}
            className="w-full flex items-center gap-3 justify-center text-xs text-muted-foreground hover:text-foreground transition-colors active:scale-95 py-3">
            <HelpCircle size={14} /> Need help? Visit our Help Center
          </button>
        </div>
      </div>
    </div>
  );
}

function AddMemoryButton({ userId, onMemoryAdded }: { userId: string | null; onMemoryAdded: (mem: any) => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [category, setCategory] = useState("general");
  const { toast } = useToast();

  const handleAdd = async () => {
    if (!userId || !key.trim() || !value.trim()) return;
    const { data, error } = await supabase.from("user_memory").insert({
      user_id: userId, memory_key: key.trim(), memory_value: value.trim(), category,
    }).select().single();
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Memory added" });
    onMemoryAdded(data);
    setKey(""); setValue(""); setCategory("general"); setOpen(false);
  };

  const categories = ["general", "personal", "preferences", "work", "education", "interests"];

  return (
    <>
      <Button variant="outline" size="sm" className="w-full rounded-full mb-3" onClick={() => setOpen(true)}>
        <Plus size={14} className="mr-2" /> Add Memory
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add Memory</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Input placeholder="What to remember (e.g. My name)" value={key} onChange={(e) => setKey(e.target.value)} className="rounded-xl" />
            <Input placeholder="Value (e.g. John)" value={value} onChange={(e) => setValue(e.target.value)} className="rounded-xl" />
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button key={c} onClick={() => setCategory(c)}
                  className={cn("px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors",
                    category === c ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"
                  )}>
                  {c}
                </button>
              ))}
            </div>
            <Button onClick={handleAdd} disabled={!key.trim() || !value.trim()} className="w-full rounded-full">
              Save Memory
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
