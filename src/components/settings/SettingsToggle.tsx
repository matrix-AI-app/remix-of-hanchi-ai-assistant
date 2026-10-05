import { LucideIcon } from "lucide-react";
import { Switch } from "@/components/ui/switch";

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
    <div className="flex items-center justify-between py-3 px-2 rounded-2xl hover:bg-accent/60 transition-colors">
      <div className="flex items-center gap-3">
        <Icon size={16} className="text-muted-foreground" />
        <div>
          <span className="text-sm font-medium text-foreground">{label}</span>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
      />
    </div>
  );
}
