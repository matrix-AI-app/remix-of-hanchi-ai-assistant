import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface IridescentOrbProps {
  size?: "sm" | "md" | "lg";
  active?: boolean;
  className?: string;
  label?: string;
}

export function IridescentOrb({ size = "md", active = false, className, label }: IridescentOrbProps) {
  const sizes = {
    sm: "h-10 w-10",
    md: "h-28 w-28 md:h-32 md:w-32",
    lg: "h-44 w-44 md:h-56 md:w-56",
  };

  return (
    <div className={cn("relative flex items-center justify-center", className)} aria-label={label}>
      <motion.div
        className={cn("orb-shadow absolute bottom-0 h-5 w-3/5 rounded-full", size === "lg" && "h-7")}
        animate={{ opacity: active ? [0.35, 0.65, 0.35] : 0.35, scaleX: active ? [0.8, 1.15, 0.8] : 1 }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className={cn("iridescent-orb relative overflow-hidden rounded-full", sizes[size])}
        animate={active ? { scale: [1, 1.06, 1], rotate: [0, 8, -4, 0] } : { scale: [1, 1.025, 1] }}
        transition={{ duration: active ? 1.8 : 4.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="orb-sheen absolute inset-0" />
        <span className="orb-highlight absolute left-[18%] top-[12%] h-1/3 w-1/2 rounded-full" />
        <span className="orb-ring absolute inset-[9%] rounded-full" />
      </motion.div>
    </div>
  );
}