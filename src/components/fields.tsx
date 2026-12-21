import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionCard({
  title,
  hint,
  action,
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-cream p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-semibold text-navy">{title}</h2>
          {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-3.5 space-y-3">{children}</div>
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={cn("block min-w-0", className)}>
      <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

export function NumberInput({
  id,
  value,
  onChange,
  suffix,
  placeholder = "0",
  step = "any",
  min = 0,
  ariaLabel,
}: {
  id?: string;
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
  placeholder?: string;
  step?: string;
  min?: number;
  ariaLabel?: string;
}) {
  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value > 0 ? String(value) : ""}
        onChange={(e) => {
          const raw = e.target.value.trim();
          if (raw === "") {
            onChange(0);
            return;
          }
          const n = Number(raw);
          onChange(Number.isFinite(n) && n >= 0 ? n : 0);
        }}
        className={cn(
          "min-h-11 w-full rounded-lg border border-line bg-paper/70 px-2.5 py-2 text-base font-medium text-foreground placeholder:text-muted-foreground/60 focus:border-navy focus:bg-cream focus:outline-none focus:ring-2 focus:ring-orange/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          suffix ? (suffix.length <= 2 ? "pr-7" : suffix.length <= 3 ? "pr-11" : "pr-14") : "",
        )}
      />
      {suffix ? (
        <span className="pointer-events-none absolute right-3 text-xs font-semibold text-muted-foreground">
          {suffix}
        </span>
      ) : null}
    </div>
  );
}

export function SelectInput({
  id,
  value,
  onChange,
  children,
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  children: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-11 w-full rounded-lg border border-line bg-paper/70 px-3 py-2 text-base font-medium text-foreground focus:border-navy focus:bg-cream focus:outline-none focus:ring-2 focus:ring-orange/40"
    >
      {children}
    </select>
  );
}
