import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded px-1.5 h-5 text-[11px] font-medium font-mono transition-colors",
  {
    variants: {
      variant: {
        default: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200",
        accent: "bg-accent-soft text-accent dark:bg-accent/15 dark:text-accent",
        success: "bg-green-50 text-green-700 border border-green-200 dark:bg-green-400/10 dark:text-green-300 dark:border-green-400/30",
        warning: "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/30",
        destructive: "bg-red-50 text-red-700 border border-red-200 dark:bg-red-400/10 dark:text-red-300 dark:border-red-400/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
