import {
  AirVent,
  Flame,
  HelpCircle,
  Phone,
  Printer,
  RotateCcw,
  Share2,
  Wind,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DuctsTab } from "@/components/ducts-tab";
import { GasTab } from "@/components/gas-tab";
import { InstallPrompt } from "@/components/install-prompt";
import { MakeupTab } from "@/components/makeup-tab";
import { O2Mark } from "@/components/mark";
import { PrintSheet } from "@/components/print-sheet";
import { ReadoutCard } from "@/components/readout-card";
import { TipsModal } from "@/components/tips-modal";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_SUBTITLE, APP_TITLE, COMPANY, NC_CODE_NOTE } from "@/lib/brand";
import { calcDucts, calcGas, calcMakeup } from "@/lib/calc";
import { shareLink } from "@/lib/share";
import { createDefaultState, loadState, saveState } from "@/lib/state";
import type { AppState, TabId } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS: { id: TabId; label: string; heading: string; icon: typeof Flame }[] = [
  { id: "gas", label: "Gas", heading: "Sizing results & openings", icon: Flame },
  { id: "makeup", label: "Makeup", heading: "Makeup needed", icon: Wind },
  { id: "ducts", label: "Ducts", heading: "Duct & fan sizing", icon: AirVent },
];

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tipsOpen, setTipsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4500);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const gasReadout = useMemo(() => calcGas(state.gas), [state.gas]);
  const makeupReadout = useMemo(() => calcMakeup(state.makeup), [state.makeup]);
  const ductsReadout = useMemo(() => calcDucts(state.ducts), [state.ducts]);

  const activeReadout =
    state.tab === "gas" ? gasReadout : state.tab === "makeup" ? makeupReadout : ductsReadout;
  const activeTabMeta = TABS.find((t) => t.id === state.tab) ?? TABS[0]!;

  async function onShare() {
    const summary = activeReadout.hasContent
      ? `${APP_NAME} (${activeTabMeta.label}): ${activeReadout.hero} — ${activeReadout.verdict}`
      : null;
    const note = await shareLink(APP_TITLE, summary);
    if (note) {
      setShareNote(note);
      window.setTimeout(() => setShareNote(null), 4000);
    }
  }

  function onResetClick() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const fresh = createDefaultState();
    fresh.tab = state.tab;
    setState(fresh);
    setConfirmReset(false);
  }

  return (
    <>
      <div className="flex min-h-dvh flex-col print:hidden">
        {/* EGS Navy Header with prominent O₂ logo */}
        <header className="sticky top-0 z-30 border-b border-navy-dark bg-navy text-cream shadow-sm">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <O2Mark className="size-10 shrink-0 sm:size-11" />
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h1 className="font-display text-xl font-semibold leading-none tracking-tight sm:text-2xl">
                    O<sub className="text-[0.65em] font-bold text-orange">2</sub>
                  </h1>
                  <span className="truncate text-xs font-semibold uppercase tracking-wider text-cream/75 sm:text-sm">
                    {APP_SUBTITLE}
                  </span>
                </div>
                <p className="truncate text-[11px] text-cream/65">
                  {COMPANY.name} · {COMPANY.location}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTipsOpen(true)}
                className="flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-cream/90 hover:bg-white/10"
                aria-label="Field tips"
              >
                <HelpCircle className="size-4" />
                <span className="hidden sm:inline">Tips</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-cream/90 hover:bg-white/10"
                aria-label="Save PDF"
              >
                <Printer className="size-4" />
                <span className="hidden sm:inline">Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void onShare()}
                className="flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-cream/90 hover:bg-white/10"
                aria-label="Share O₂"
              >
                <Share2 className="size-4" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <a
                href={COMPANY.phoneTel}
                className="flex min-h-11 items-center gap-1.5 rounded-lg bg-orange px-3 text-sm font-bold text-navy hover:bg-orange-dark"
              >
                <Phone className="size-4" />
                <span className="hidden sm:inline">Call EGS</span>
              </a>
            </div>
          </div>
        </header>

        <InstallPrompt />

        {shareNote ? (
          <div
            role="status"
            className="border-b border-line bg-warn-bg px-4 py-2 text-center text-sm font-medium text-navy"
          >
            {shareNote}
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-4xl flex-1 space-y-4 px-3 py-4 sm:px-5 sm:py-6">
          {/* Job name + 2-tap Reset */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={state.jobName}
              onChange={(e) => setState({ ...state, jobName: e.target.value })}
              placeholder="Job / address (optional, prints on PDF)"
              aria-label="Job name or address"
              className="min-h-11 flex-1 rounded-xl border border-line bg-cream px-3.5 py-2 text-base font-medium text-foreground placeholder:text-muted-foreground/70 focus:border-navy focus:outline-none focus:ring-2 focus:ring-orange/40"
            />
            <Button
              type="button"
              variant={confirmReset ? "default" : "secondary"}
              size="sm"
              className={cn("min-h-11 shrink-0 px-3.5", confirmReset && "bg-danger text-cream hover:bg-danger/90")}
              onClick={onResetClick}
            >
              <RotateCcw className="size-4" />
              {confirmReset ? "Clear it" : "Reset"}
            </Button>
          </div>

          {/* 3 Main Tabs */}
          <nav
            className="grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-2/80 p-1.5"
            aria-label="Calculators"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = state.tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setState({ ...state, tab: t.id })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold transition sm:text-base",
                    active
                      ? "bg-navy text-cream shadow-sm"
                      : "text-navy/80 hover:bg-cream/70 hover:text-navy",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-orange" : "text-navy/70")} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Pinned big readout card */}
          <ReadoutCard readout={activeReadout} actionsHeading={activeTabMeta.heading} />

          {/* Active calculator inputs */}
          {state.tab === "gas" ? (
            <GasTab gas={state.gas} onChange={(gas) => setState({ ...state, gas })} />
          ) : state.tab === "makeup" ? (
            <MakeupTab
              makeup={state.makeup}
              onChange={(makeup) => setState({ ...state, makeup })}
            />
          ) : (
            <DuctsTab ducts={state.ducts} onChange={(ducts) => setState({ ...state, ducts })} />
          )}

          {/* NC Code Note on main screen */}
          <aside className="rounded-xl border border-line bg-cream/80 p-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <strong className="text-navy">NC Code Note:</strong> {NC_CODE_NOTE}
          </aside>
        </main>

        {/* EGS Footer */}
        <footer className="mt-6 border-t border-line bg-navy text-cream">
          <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-3 px-4 py-5 sm:flex-row sm:items-center sm:px-5">
            <div className="space-y-0.5 text-sm">
              <div className="font-display font-semibold text-cream">
                {COMPANY.name} · {COMPANY.location}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cream/75">
                <a
                  href={COMPANY.website}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-orange/70 underline-offset-2 hover:text-cream"
                >
                  {COMPANY.websiteLabel}
                </a>
                <span>·</span>
                <a href={COMPANY.phoneTel} className="hover:text-cream">
                  {COMPANY.phoneDisplay}
                </a>
              </div>
            </div>
            <a
              href={COMPANY.phoneTel}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-navy hover:bg-orange-dark"
            >
              <Phone className="size-4" />
              Call EGS · {COMPANY.phoneDisplay}
            </a>
          </div>
        </footer>

        {tipsOpen ? <TipsModal onClose={() => setTipsOpen(false)} /> : null}
      </div>

      {/* Print-only clean PDF job sheet */}
      <PrintSheet
        state={state}
        gas={gasReadout}
        makeup={makeupReadout}
        ducts={ductsReadout}
      />
    </>
  );
}
