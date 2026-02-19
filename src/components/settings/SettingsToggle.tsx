import { LucideIcon } from "lucide-react";

interface SettingsToggleProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function SettingsToggle({ 
  icon: Icon, 
  label, 
  description,
  checked, 
  onChange,
  disabled = false
}: SettingsToggleProps) {
  return (
    <div className="flex items-center justify-between py-3 px-3 hover:bg-white/5 rounded-xl transition-colors">
      <div className="flex items-center gap-3">
        <Icon size={18} className="text-muted-foreground" />
        <div>
          <span className="text-sm font-medium text-foreground">{label}</span>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`w-[52px] h-7 rounded-full relative transition-all duration-300 ${
          checked 
            ? "bg-primary shadow-red-sm" 
            : "bg-white/10"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <div
          className={`w-[22px] h-[22px] bg-white rounded-full absolute top-[3px] shadow-md transition-all duration-300 ${
            checked ? "right-[3px]" : "left-[3px]"
          }`}
        />
      </button>
    </div>
  );
}
