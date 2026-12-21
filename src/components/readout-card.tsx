import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { Readout, ReadoutStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  ReadoutStatus,
  { badge: string; bar: string; badgeClass: string; heroClass: string }
> = {
  idle: {
    badge: "Ready",
    bar: "bg-line",
    badgeClass: "bg-surface-2 text-muted-foreground",
    heroClass: "text-navy",
  },
  ok: {
    badge: "Good",
    bar: "bg-ok",
    badgeClass: "bg-ok-bg text-ok",
    heroClass: "text-ok",
  },
  tight: {
    badge: "Tight",
    bar: "bg-orange",
    badgeClass: "bg-warn-bg text-warn",
    heroClass: "text-warn",
  },
  short: {
    badge: "Short",
    bar: "bg-danger",
    badgeClass: "bg-danger-bg text-danger",
    heroClass: "text-danger",
  },
};

export function ReadoutCard({
  readout,
  actionsHeading,
}: {
  readout: Readout;
  actionsHeading: string;
}) {
  // Results open automatically whenever there is at least one action; user can still toggle.
  const [actionsCollapsed, setActionsCollapsed] = useState(false);
  const [mathOpen, setMathOpen] = useState(false);

  const meta = STATUS_META[readout.status];
  const hasActions = readout.actions.length > 0;
  const showActions = hasActions && !actionsCollapsed;

  return (
    <section
      className="overflow-hidden rounded-xl border border-line bg-cream shadow-[var(--shadow-card)]"
      aria-live="polite"
    >
      <div className={cn("h-1.5 w-full", meta.bar)} />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span
                className={cn(
                  "font-display text-4xl font-semibold tracking-tight sm:text-5xl",
                  meta.heroClass,
                )}
              >
                {readout.hero}
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider",
                  meta.badgeClass,
                )}
              >
                {meta.badge}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-muted-foreground">{readout.caption}</p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-foreground sm:text-base">
          {readout.verdict}
        </p>

        {readout.stats.length > 0 ? (
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-surface-2/70 p-2.5">
            {readout.stats.map((st) => (
              <div key={st.label} className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {st.label}
                </div>
                <div className="mt-0.5 truncate text-sm font-bold text-navy sm:text-base">
                  {st.value}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {hasActions ? (
          <div className="mt-4 border-t border-line pt-3">
            <button
              type="button"
              onClick={() => setActionsCollapsed((c) => !c)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm font-bold text-navy hover:bg-surface-2/70"
              aria-expanded={showActions}
            >
              <span>
                {actionsHeading} ({readout.actions.length})
              </span>
              {showActions ? (
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
              )}
            </button>
            {showActions ? (
              <div className="mt-2 space-y-2.5">
                {readout.actions.map((act, idx) => (
                  <div
                    key={`${act.title}-${idx}`}
                    className="rounded-lg border border-line bg-paper/70 p-3"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-navy">{act.title}</span>
                      <span className="rounded-md bg-navy px-2 py-0.5 text-sm font-bold text-cream">
                        {act.figure}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
                      {act.detail}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {readout.formulas.length > 0 ? (
          <div className="mt-2 border-t border-line pt-2">
            <button
              type="button"
              onClick={() => setMathOpen((o) => !o)}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm font-semibold text-muted-foreground hover:bg-surface-2/70 hover:text-navy"
              aria-expanded={mathOpen}
            >
              <span>The math ({readout.formulas.length} steps)</span>
              {mathOpen ? (
                <ChevronUp className="size-4 shrink-0" />
              ) : (
                <ChevronDown className="size-4 shrink-0" />
              )}
            </button>
            {mathOpen ? (
              <ul className="mt-2 space-y-1.5 rounded-lg bg-surface-2/60 p-3 text-xs leading-relaxed text-foreground sm:text-sm">
                {readout.formulas.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-orange-ink">·</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
