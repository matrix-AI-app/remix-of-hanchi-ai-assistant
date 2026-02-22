import { X, Globe, Lightbulb, Shield, Brain, GraduationCap } from "lucide-react";
import { ActiveAddons } from "./EnhancedPlusMenu";

interface AddonChipsProps {
  activeAddons: ActiveAddons;
  onRemove: (addon: keyof ActiveAddons) => void;
}

const addonConfig: Record<keyof ActiveAddons, { icon: React.ReactNode; label: string }> = {
  search: { icon: <Globe size={12} />, label: "Search" },
  thinking: { icon: <Lightbulb size={12} />, label: "Think" },
  jailbreak: { icon: <Shield size={12} />, label: "Unrestricted" },
  deepResearch: { icon: <Brain size={12} />, label: "Research" },
  study: { icon: <GraduationCap size={12} />, label: "Study" },
};

export const AddonChips = ({ activeAddons, onRemove }: AddonChipsProps) => {
  const activeKeys = Object.entries(activeAddons)
    .filter(([_, active]) => active)
    .map(([key]) => key as keyof ActiveAddons);

  if (activeKeys.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {activeKeys.map((key) => {
        const config = addonConfig[key];
        return (
          <button
            key={key}
            onClick={() => onRemove(key)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-border text-foreground bg-accent hover:bg-muted transition-colors animate-chip-enter"
          >
            {config.icon}
            <span>{config.label}</span>
            <X size={10} className="text-muted-foreground" />
          </button>
        );
      })}
    </div>
  );
};
