import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-surface-2 text-muted-foreground border border-border",
        accent: "bg-accent text-accent-foreground border border-accent",
        warn: "bg-warn/15 text-warn border border-warn/25",
        ok: "bg-ok/15 text-ok border border-ok/25",
        danger: "bg-danger/15 text-danger border border-danger/25",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
