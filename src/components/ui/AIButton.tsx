import React from "react";
import { cn } from "@/lib/utils";

interface AIButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const AIButton = React.forwardRef<HTMLButtonElement, AIButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded border transition-all duration-300 focus:outline-none disabled:opacity-50 disabled:pointer-events-none uppercase tracking-wider font-semibold";
    
    // Neon Futuristic Variants
    const variants = {
      primary: "bg-[#00d9ff] text-black font-bold shadow-[0_0_20px_rgba(0,217,255,0.4)] hover:scale-105 rounded-xl border border-transparent",
      secondary: "bg-white/10 text-white font-bold hover:bg-white/20 rounded-xl border border-transparent",
      outline: "bg-transparent text-[#00d9ff] border border-[#00d9ff]/30 hover:bg-[#00d9ff]/10 rounded-xl",
      ghost: "bg-transparent border-transparent text-[#00d9ff]/70 hover:text-[#00d9ff] hover:bg-white/5 rounded-xl",
    };

    const sizes = {
      sm: "h-8 px-3 text-xs",
      md: "h-10 px-5 text-sm",
      lg: "h-12 px-8 text-base",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
AIButton.displayName = "AIButton";
