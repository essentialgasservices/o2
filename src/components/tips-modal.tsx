import { X } from "lucide-react";

const TIP_SECTIONS = [
  {
    title: "How to read O₂",
    lines: [
      "The big percent at the top is the answer. Under 100% the room, makeup, or duct can handle it. Over 100% you are short.",
      "Sizing results open automatically as soon as there is an answer. Tap 'The math' anytime to show the exact step-by-step code formula.",
      "Save PDF prints a clean job sheet (skipping blank tabs). Reset → Clear it starts a fresh job.",
    ],
  },
  {
    title: "Gas (Combustion Air)",
    lines: [
      "Tankless water heaters default to Direct Vent (sealed combustion). If the unit pulls indoor room air, switch it to Fan-assisted.",
      "Vent-free heaters burn in the room and products stay there — count every Btu and never mark them direct-vent.",
      "A closable door does not connect two rooms. Metal louvers are 75% free; wood louvers are 25% free.",
      "Single high opening (IFGC 304.6.2) requires at least 1″ clearance at sides/back and 6″ at front. Outdoor screens must be at least 1/4″ mesh (IFGC 304.10).",
    ],
  },
  {
    title: "Makeup Air (NC 2018 default)",
    lines: [
      "NC currently enforces the 2018 NC Residential Code (M1503.4): makeup matches exhaust ABOVE 400 CFM — or ABOVE 600 CFM if every appliance in the home is direct-vent, power-vent, unvented, or electric.",
      "You can flip to Model IRC 2024 (full exhaust over 400 CFM) for future reference — NC 2024 codes take effect no earlier than May 1, 2027.",
      "Enter makeup air being provided to verify whether your planned damper/fan covers the requirement right in the top banner.",
      "A dryer in a closet needs 100 in² of permanent FREE area through the door (NC Fuel Gas 614.6). The 200 CFM dryer makeup trigger is a 2024 model IRC rule.",
    ],
  },
  {
    title: "Ducts & Ventilation",
    lines: [
      "Field velocity check, not a full Manual D. Long runs, wet coils, and dirty filters still eat static pressure.",
      "Use the existing-duct checker for either round or rectangular (W × H) ducts.",
      "Whole-house ventilation (NCRC M1507.3.3 / IRC M1505.4.3) is fresh air for people, not combustion air.",
    ],
  },
];

export function TipsModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy/60 p-3 sm:items-center print:hidden"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-cream p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="o2-tips-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <h2 id="o2-tips-title" className="font-display text-xl font-semibold text-navy">
            Field tips &amp; code notes
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-2 hover:text-navy"
            aria-label="Close tips"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {TIP_SECTIONS.map((sec) => (
            <div key={sec.title}>
              <h3 className="text-sm font-bold uppercase tracking-wider text-orange-ink">
                {sec.title}
              </h3>
              <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-foreground">
                {sec.lines.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-bold text-navy">·</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
