import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowLeft, Search, MessageSquare, Image as ImageIcon, Mic,
  Globe, Brain, Sparkles, Shield, BookOpen, HelpCircle,
  Keyboard, Zap, FileText
} from "lucide-react";
import { BottomNavBar } from "@/components/BottomNavBar";

const FAQ_DATA = [
  {
    category: "Getting Started",
    icon: Zap,
    items: [
      { q: "What is Matrix AI?", a: "Matrix AI is your intelligent AI assistant. It can answer questions, write essays, create images, translate between languages, and help with everyday tasks." },
      { q: "Is Matrix AI free to use?", a: "Yes! Matrix AI is completely free with no premium tiers. All features including image generation, voice translation, and more are available to everyone." },
      { q: "How do I start a conversation?", a: "Simply type your question or request in the chat input at the bottom of the screen and press Enter or tap the send button." },
    ]
  },
  {
    category: "Chat Features",
    icon: MessageSquare,
    items: [
      { q: "What is Think Mode?", a: "Think Mode makes Matrix AI analyze your question more deeply before responding. Enable it using the toggle in the header for more thoughtful answers." },
      { q: "How do I search the web?", a: "Toggle the 'Web' switch in the header to enable web search. Matrix AI will search the internet for real-time information and include sources." },
      { q: "Can I edit my messages?", a: "Yes! Hover over any of your sent messages and click the edit icon to modify it. Matrix AI will regenerate a new response." },
      { q: "How do I regenerate a response?", a: "Click the regenerate icon below any AI response to get a new answer to the same question." },
    ]
  },
  {
    category: "Image & Creative",
    icon: ImageIcon,
    items: [
      { q: "How do I create images?", a: "Click the + button and select 'Create image' or simply ask Matrix AI to 'create an image of...'. You can choose from multiple styles." },
      { q: "Can I download generated images?", a: "Yes! Every generated image has download and share buttons. You can save them directly to your device." },
    ]
  },
  {
    category: "Voice & Translation",
    icon: Mic,
    items: [
      { q: "How does voice translation work?", a: "Open 'Voice Translation' from the + menu. Record yourself speaking, and Matrix AI will translate and speak the translation in your target language." },
      { q: "Which languages does Matrix AI support?", a: "Matrix AI supports English, Hausa, Nigerian Pidgin, and more for both text and voice interactions." },
    ]
  },
  {
    category: "Writing & Essays",
    icon: FileText,
    items: [
      { q: "How does Matrix AI write essays?", a: "Matrix AI writes in natural, clear English with simple vocabulary. It avoids robotic AI phrases and uses direct vocabulary that feels human." },
      { q: "Can Matrix AI help with exam prep?", a: "Absolutely! Use prompts from the Learning category or ask directly. Matrix AI can explain concepts, create practice questions, and help you study." },
    ]
  },
  {
    category: "Privacy & Safety",
    icon: Shield,
    items: [
      { q: "Is my data private?", a: "Your conversations are stored securely and only accessible to you. You can delete individual conversations or all your data from Settings." },
      { q: "What does Matrix AI remember about me?", a: "Matrix AI learns facts about you to personalize responses. View and manage these in Settings > Memory." },
    ]
  },
];

const KEYBOARD_SHORTCUTS = [
  { keys: ["⌘", "K"], action: "Open search" },
  { keys: ["⌘", "N"], action: "New conversation" },
  { keys: ["⌘", "P"], action: "Open prompt library" },
  { keys: ["⌘", "/"], action: "Show keyboard shortcuts" },
  { keys: ["Enter"], action: "Send message" },
  { keys: ["Shift", "Enter"], action: "New line in message" },
  { keys: ["Esc"], action: "Close dialog/panel" },
  { keys: ["⌘", ","], action: "Open settings" },
];

export default function Help() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFAQ = FAQ_DATA.map(category => ({
    ...category,
    items: category.items.filter(item =>
      item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.a.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(category => category.items.length > 0);

  return (
    <div className="flex flex-col min-h-screen bg-background pb-16 md:pb-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b border-border px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/chat")}
            className="h-9 w-9"
          >
            <ArrowLeft size={18} />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Help Center</h1>
        </div>
      </div>

      <div className="flex-1 p-4 max-w-3xl mx-auto w-full">
        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Search help articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-10 rounded-lg bg-secondary border-border text-sm"
          />
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          {[
            { icon: BookOpen, label: "Prompts", path: "/prompts" },
            { icon: Sparkles, label: "Discover", path: "/discover" },
            { icon: Brain, label: "Settings", path: "/settings" },
            { icon: MessageSquare, label: "Chat", path: "/chat" },
          ].map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center gap-1.5 p-3 rounded-lg bg-secondary border border-border hover:bg-secondary/80 transition-colors"
            >
              <item.icon size={20} className="text-muted-foreground" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Keyboard Shortcuts */}
        <div className="mb-6 p-4 rounded-lg bg-secondary border border-border">
          <div className="flex items-center gap-2 mb-3">
            <Keyboard size={16} className="text-muted-foreground" />
            <h2 className="text-sm font-semibold">Keyboard Shortcuts</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KEYBOARD_SHORTCUTS.map((shortcut, index) => (
              <div key={index} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{shortcut.action}</span>
                <div className="flex items-center gap-1">
                  {shortcut.keys.map((key, i) => (
                    <kbd key={i} className="px-1.5 py-0.5 rounded bg-background border border-border text-[10px] font-mono">
                      {key}
                    </kbd>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Sections */}
        <div className="space-y-5">
          {filteredFAQ.map((category) => {
            const Icon = category.icon;
            return (
              <div key={category.category}>
                <div className="flex items-center gap-2 mb-2">
                  <Icon size={16} className="text-muted-foreground" />
                  <h2 className="text-sm font-semibold">{category.category}</h2>
                </div>
                <Accordion type="single" collapsible className="space-y-1">
                  {category.items.map((item, index) => (
                    <AccordionItem
                      key={index}
                      value={`${category.category}-${index}`}
                      className="border border-border rounded-lg px-3 bg-background"
                    >
                      <AccordionTrigger className="text-left text-sm py-3 hover:no-underline">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground pb-3">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            );
          })}
        </div>

        {filteredFAQ.length === 0 && (
          <div className="text-center py-12">
            <HelpCircle size={40} className="mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No results found for "{searchQuery}"</p>
          </div>
        )}

        {/* Contact */}
        <div className="mt-8 p-5 rounded-lg bg-secondary border border-border text-center">
          <h3 className="text-sm font-semibold mb-1">Still need help?</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Ask Matrix AI directly — it knows everything about itself!
          </p>
          <Button onClick={() => navigate("/chat")} size="sm" className="rounded-full">
            <MessageSquare size={14} className="mr-1.5" />
            Ask Matrix AI
          </Button>
        </div>
      </div>
      <BottomNavBar />
    </div>
  );
}
