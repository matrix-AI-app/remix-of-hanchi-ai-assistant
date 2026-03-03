import { ChevronDown, Zap, Brain, Sparkles, Rocket, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface AIModel {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
}

export const AI_MODELS: AIModel[] = [
  { id: 'gemini-flash', name: 'Matrix Fast', description: 'Quick responses, great for most tasks', icon: <Zap className="w-4 h-4 text-amber-500" />, badge: 'Default' },
  { id: 'gemini-pro', name: 'Matrix Pro', description: 'Deep reasoning & complex analysis', icon: <Brain className="w-4 h-4 text-violet-500" /> },
  { id: 'gpt-5-mini', name: 'GPT-5 Mini', description: 'Balanced power & speed', icon: <Sparkles className="w-4 h-4 text-emerald-500" /> },
  { id: 'gpt-5', name: 'GPT-5', description: 'Most powerful reasoning', icon: <Star className="w-4 h-4 text-blue-500" /> },
  { id: 'deep-think', name: 'Deep Think', description: 'Extended thinking for complex problems', icon: <Rocket className="w-4 h-4 text-orange-500" />, badge: 'Pro' },
];

interface AIModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
}

export function AIModelSelector({ selectedModel, onModelChange }: AIModelSelectorProps) {
  const currentModel = AI_MODELS.find(m => m.id === selectedModel) || AI_MODELS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-1.5 font-medium h-10 px-3 text-foreground hover:bg-accent active:bg-accent/80 rounded-full">
          <span className="text-base">Matrix AI</span>
          <ChevronDown size={16} className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-2xl p-1">
        <div className="px-3 py-2 text-xs font-medium text-muted-foreground">Model</div>
        <DropdownMenuSeparator />
        {AI_MODELS.map((model) => (
          <DropdownMenuItem
            key={model.id}
            onClick={() => onModelChange(model.id)}
            className={`flex items-start gap-3 py-3 px-3 cursor-pointer rounded-xl ${selectedModel === model.id ? 'bg-accent' : ''}`}
          >
            <div className="mt-0.5">{model.icon}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{model.name}</span>
                {model.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground">{model.badge}</span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{model.description}</p>
            </div>
            {selectedModel === model.id && <div className="w-2 h-2 rounded-full bg-foreground mt-2" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
