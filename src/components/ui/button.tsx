import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-[colors,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#1E4E8C] text-white hover:bg-[#163A6B] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] shadow-sm",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-slate-300 dark:border-blue-800 bg-white dark:bg-[#10213A] text-slate-900 dark:text-slate-100 hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-[#EBF2FA] dark:hover:bg-[#162D4D] hover:text-[#163A6B] dark:hover:text-white",
        link: "text-[#1E4E8C] dark:text-[#60A5FA] underline-offset-4 hover:underline",
        brand: "bg-[#F5C542] text-[#0B172A] hover:bg-[#E5AF1E] border border-[#D9A314] shadow-sm font-bold",
        starshop: "bg-[#F5C542] text-[#0B172A] hover:bg-[#E5AF1E] border border-[#D9A314] shadow-sm font-bold",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = "Button";
export { Button, buttonVariants };
