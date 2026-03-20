import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface AIModel {
  id: string;
  name: string;
  description: string;
}

export const AI_MODELS: AIModel[] = [
  { id: 'gemini-flash', name: 'Matrix Fast', description: 'Quick responses' },
  { id: 'gemini-pro', name: 'Matrix Pro', description: 'Deep reasoning' },
  { id: 'gpt-5-mini', name: 'GPT-5 Mini', description: 'Balanced' },
  { id: 'gpt-5', name: 'GPT-5', description: 'Most powerful' },
  { id: 'deep-think', name: 'Deep Think', description: 'Extended thinking' },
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
        <Button variant="ghost" className="flex items-center gap-1 font-medium h-9 px-2.5 text-foreground hover:bg-accent rounded-lg">
          <span className="text-sm font-semibold">Matrix AI</span>
          <ChevronDown size={14} className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 rounded-xl p-1">
        {AI_MODELS.map((model) => (
          <DropdownMenuItem
            key={model.id}
            onClick={() => onModelChange(model.id)}
            className={`flex items-start gap-2 py-2.5 px-3 cursor-pointer rounded-lg ${selectedModel === model.id ? 'bg-accent' : ''}`}
          >
            <div className="flex-1">
              <span className="text-sm font-medium">{model.name}</span>
              <p className="text-[11px] text-muted-foreground">{model.description}</p>
            </div>
            {selectedModel === model.id && <div className="w-1.5 h-1.5 rounded-full bg-foreground mt-2" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
