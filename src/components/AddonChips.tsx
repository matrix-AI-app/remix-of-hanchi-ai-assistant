import { X, Globe, Lightbulb, Shield, Brain, GraduationCap } from "lucide-react";
import { ActiveAddons } from "./EnhancedPlusMenu";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface AddonChipsProps {
  activeAddons: ActiveAddons;
  onRemove: (addon: keyof ActiveAddons) => void;
}

const addonConfig: Record<keyof ActiveAddons, { icon: React.ReactNode; label: string; color: string; bgGlow: string }> = {
  search: { icon: <Globe size={16} />, label: "Web Search", color: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30", bgGlow: "shadow-sky-500/20" },
  thinking: { icon: <Lightbulb size={16} />, label: "Think Deeper", color: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30", bgGlow: "shadow-amber-500/20" },
  jailbreak: { icon: <Shield size={16} />, label: "Unrestricted", color: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30", bgGlow: "shadow-red-500/20" },
  deepResearch: { icon: <Brain size={16} />, label: "Deep Research", color: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30", bgGlow: "shadow-indigo-500/20" },
  study: { icon: <GraduationCap size={16} />, label: "Study Mode", color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30", bgGlow: "shadow-emerald-500/20" },
};

export const AddonChips = ({ activeAddons, onRemove }: AddonChipsProps) => {
  const activeKeys = Object.entries(activeAddons)
    .filter(([_, active]) => active)
    .map(([key]) => key as keyof ActiveAddons);

  if (activeKeys.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mb-3">
      <AnimatePresence>
        {activeKeys.map((key) => {
          const config = addonConfig[key];
          return (
            <motion.button
              key={key}
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -4 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              onClick={() => onRemove(key)}
              className={cn(
                "flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-semibold border transition-all active:scale-95 shadow-md",
                config.color,
                config.bgGlow
              )}
            >
              {config.icon}
              <span>{config.label}</span>
              <X size={14} className="opacity-60 ml-0.5" />
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
