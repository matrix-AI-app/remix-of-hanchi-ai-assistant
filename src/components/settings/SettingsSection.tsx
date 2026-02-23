import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface SettingsSectionProps {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

export function SettingsSection({ title, icon: Icon, children, className }: SettingsSectionProps) {
  return (
    <div className={cn("bg-background border border-border rounded-lg p-4", className)}>
      <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
        <Icon className="text-muted-foreground" size={16} />
        {title}
      </h2>
      {children}
    </div>
  );
}
