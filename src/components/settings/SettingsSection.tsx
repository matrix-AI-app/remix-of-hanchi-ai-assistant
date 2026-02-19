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
    <div className={cn("card-feature p-6", className)}>
      <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center">
          <Icon className="text-primary" size={18} />
        </div>
        {title}
      </h2>
      {children}
    </div>
  );
}
