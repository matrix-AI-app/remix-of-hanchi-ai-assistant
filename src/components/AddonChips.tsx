import { X, Globe, Lightbulb, Shield, Brain, GraduationCap } from "lucide-react";
import { ActiveAddons } from "./EnhancedPlusMenu";
import { cn } from "@/lib/utils";

interface AddonChipsProps {
  activeAddons: ActiveAddons;
  onRemove: (addon: keyof ActiveAddons) => void;
}

const addonConfig: Record<keyof ActiveAddons, { icon: React.ReactNode; label: string; color: string }> = {
  search: { icon: <Globe size={14} />, label: "Web Search", color: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30" },
  thinking: { icon: <Lightbulb size={14} />, label: "Think Deeper", color: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" },
  jailbreak: { icon: <Shield size={14} />, label: "Unrestricted", color: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30" },
  deepResearch: { icon: <Brain size={14} />, label: "Deep Research", color: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30" },
  study: { icon: <GraduationCap size={14} />, label: "Study Mode", color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" },
};

export const AddonChips = ({ activeAddons, onRemove }: AddonChipsProps) => {
  const activeKeys = Object.entries(activeAddons)
    .filter(([_, active]) => active)
    .map(([key]) => key as keyof ActiveAddons);

  if (activeKeys.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mb-2">
      {activeKeys.map((key) => {
        const config = addonConfig[key];
        return (
          <button
            key={key}
            onClick={() => onRemove(key)}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium border transition-all active:scale-95 animate-chip-enter",
              config.color
            )}
          >
            {config.icon}
            <span>{config.label}</span>
            <X size={12} className="opacity-60 ml-0.5" />
          </button>
        );
      })}
    </div>
  );
};
