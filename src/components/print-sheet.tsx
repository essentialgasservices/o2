import { APP_NAME, APP_SUBTITLE, COMPANY, NC_CODE_NOTE } from "@/lib/brand";
import { fmt } from "@/lib/calc";
import { VENT_OPTIONS } from "@/lib/presets";
import type { AppState, Readout } from "@/lib/types";

function PrintSection({
  title,
  readout,
  summaryLines,
}: {
  title: string;
  readout: Readout;
  summaryLines: string[];
}) {
  return (
    <section className="mb-6 break-inside-avoid border-b border-gray-300 pb-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-[#0a1f44]">{title}</h2>
        <span className="text-base font-bold text-[#0a1f44]">
          {readout.hero} — {readout.status.toUpperCase()}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-800">{readout.verdict}</p>

      {summaryLines.length > 0 ? (
        <div className="mt-2 rounded border border-gray-200 bg-gray-50 p-2.5 text-xs text-gray-800">
          {summaryLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      ) : null}

      {readout.actions.length > 0 ? (
        <div className="mt-2.5 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Sizing results
          </div>
          {readout.actions.map((a, i) => (
            <div key={i} className="text-xs text-gray-900">
              <strong>{a.title}: {a.figure}</strong> — {a.detail}
            </div>
          ))}
        </div>
      ) : null}

      {readout.formulas.length > 0 ? (
        <div className="mt-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-600">
            Calculations
          </div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-gray-700">
            {readout.formulas.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export function PrintSheet({
  state,
  gas,
  makeup,
  ducts,
}: {
  state: AppState;
  gas: Readout;
  makeup: Readout;
  ducts: Readout;
}) {
  const ventLabel = (id: string) => VENT_OPTIONS.find((v) => v.id === id)?.label ?? id;

  const gasSummary = [
    ...state.gas.spaces
      .filter((s) => s.length > 0 || s.width > 0 || s.height > 0)
      .map((s) => `Space: ${s.name || "Room"} (${s.length} × ${s.width} × ${s.height} ft)`),
    ...state.gas.appliances
      .filter((a) => a.btu > 0)
      .map(
        (a) =>
          `Equipment: ${a.name || "Unnamed appliance"} — ${fmt(a.btu)} Btu/h (${ventLabel(a.vent)})`,
      ),
  ];

  const makeupSummary = [
    `Code mode: ${state.makeup.codeBook === "nc-2018" ? "NC 2018 (M1503.4)" : "Model IRC 2024 (M1503.6)"} · ${state.makeup.sealedOnly ? "All-sealed / electric house" : "Atmospheric / draft-hood appliance present"}`,
    ...state.makeup.rows
      .filter((r) => r.cfm > 0 || r.kind === "dryer-closet")
      .map((r) => `Exhaust: ${r.name || r.kind} — ${r.cfm > 0 ? `${fmt(r.cfm)} CFM` : "Closet check"}`),
    ...(state.makeup.providedCfm > 0
      ? [`Makeup provided: ${fmt(state.makeup.providedCfm)} CFM`]
      : []),
  ];

  const ductsSummary = [`Mode: ${state.ducts.mode}`];
  const anyContent = gas.hasContent || makeup.hasContent || ducts.hasContent;

  return (
    <div className="hidden print:block bg-white text-black">
      <header className="mb-5 flex items-start justify-between border-b-2 border-[#0a1f44] pb-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0a1f44]">
            {APP_NAME} — {APP_SUBTITLE}
          </h1>
          <p className="text-xs text-gray-600">
            {state.jobName ? `Job: ${state.jobName} · ` : ""}
            Printed {new Date().toLocaleDateString("en-US")}
          </p>
        </div>
        <div className="text-right text-xs text-gray-700">
          <div className="font-bold text-[#0a1f44]">{COMPANY.name}</div>
          <div>
            {COMPANY.phoneDisplay} · {COMPANY.location}
          </div>
          <div>{COMPANY.websiteLabel}</div>
        </div>
      </header>

      {!anyContent ? (
        <p className="text-sm text-gray-600">
          No calculator entries yet. Enter room dimensions, appliances, exhaust fans, or duct CFM before printing.
        </p>
      ) : (
        <>
          {gas.hasContent ? (
            <PrintSection title="Gas — Combustion Air" readout={gas} summaryLines={gasSummary} />
          ) : null}
          {makeup.hasContent ? (
            <PrintSection title="Makeup Air" readout={makeup} summaryLines={makeupSummary} />
          ) : null}
          {ducts.hasContent ? (
            <PrintSection title="Ducts & Ventilation" readout={ducts} summaryLines={ductsSummary} />
          ) : null}
        </>
      )}

      <footer className="mt-4 text-[11px] leading-relaxed text-gray-600">
        <strong>Code note:</strong> {NC_CODE_NOTE}
      </footer>
    </div>
  );
}
