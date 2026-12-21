import { Field, NumberInput, SectionCard, SelectInput } from "@/components/fields";
import { MIN_LOUVER_PERCENT } from "@/lib/calc";
import { DUCT_JOBS, RUN_TIME_OPTIONS, TONNAGE_QUICK_CFM } from "@/lib/presets";
import type { DuctState, DuctSubMode, ExistingDuctShape } from "@/lib/types";
import { cn } from "@/lib/utils";

const SUB_MODES: { id: DuctSubMode; label: string }[] = [
  { id: "duct", label: "Duct sizing" },
  { id: "grille", label: "Grille check" },
  { id: "whole-house", label: "Whole-house" },
  { id: "local", label: "Local exhaust" },
];

export function DuctsTab({
  ducts,
  onChange,
}: {
  ducts: DuctState;
  onChange: (next: DuctState) => void;
}) {
  return (
    <div className="space-y-4">
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        role="tablist"
        aria-label="Ducts and ventilation calculators"
      >
        {SUB_MODES.map((m) => {
          const active = ducts.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ ...ducts, mode: m.id })}
              className={cn(
                "min-h-11 rounded-xl border px-3 py-2 text-sm font-bold transition",
                active
                  ? "border-navy bg-navy text-cream shadow-sm"
                  : "border-line bg-cream text-navy hover:bg-surface-2",
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {ducts.mode === "duct" ? (
        <SectionCard
          title="Duct velocity sizing"
          hint="Quick field velocity sizing for supply, return, transfer, makeup, and flex ducts."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Duct job">
              <SelectInput
                value={ducts.jobId}
                onChange={(jobId) => onChange({ ...ducts, jobId })}
              >
                {DUCT_JOBS.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.label} ({j.design}/{j.max} fpm)
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Airflow to move">
              <NumberInput
                value={ducts.cfm}
                onChange={(cfm) => onChange({ ...ducts, cfm })}
                suffix="CFM"
                placeholder="e.g. 400"
              />
            </Field>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Quick fill (400 CFM / ton)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TONNAGE_QUICK_CFM.map((t) => (
                <button
                  key={t.tons}
                  type="button"
                  onClick={() => onChange({ ...ducts, cfm: t.cfm })}
                  className={cn(
                    "min-h-9 rounded-lg border px-2.5 py-1 text-xs font-bold transition",
                    ducts.cfm === t.cfm
                      ? "border-orange bg-orange text-navy"
                      : "border-line bg-paper text-navy hover:bg-surface-2",
                  )}
                >
                  {t.tons} ({t.cfm})
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-paper/50 p-3 space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Check an existing duct (optional)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "none", label: "None" },
                  { id: "round", label: "Round" },
                  { id: "rect", label: "Rectangular" },
                ] as { id: ExistingDuctShape; label: string }[]
              ).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => onChange({ ...ducts, existingShape: sh.id })}
                  className={cn(
                    "min-h-10 rounded-lg border px-2 text-sm font-semibold transition",
                    ducts.existingShape === sh.id
                      ? "border-navy bg-navy text-cream"
                      : "border-line bg-cream text-navy hover:bg-surface-2",
                  )}
                >
                  {sh.label}
                </button>
              ))}
            </div>

            {ducts.existingShape === "round" ? (
              <Field label="Existing round diameter">
                <NumberInput
                  value={ducts.existingDia}
                  onChange={(existingDia) => onChange({ ...ducts, existingDia })}
                  suffix="in"
                  placeholder="e.g. 8"
                />
              </Field>
            ) : null}

            {ducts.existingShape === "rect" ? (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Existing width">
                  <NumberInput
                    value={ducts.existingWidth}
                    onChange={(existingWidth) => onChange({ ...ducts, existingWidth })}
                    suffix="in"
                    placeholder="e.g. 12"
                  />
                </Field>
                <Field label="Existing height">
                  <NumberInput
                    value={ducts.existingHeight}
                    onChange={(existingHeight) => onChange({ ...ducts, existingHeight })}
                    suffix="in"
                    placeholder="e.g. 8"
                  />
                </Field>
              </div>
            ) : null}
          </div>
        </SectionCard>
      ) : null}

      {ducts.mode === "grille" ? (
        <SectionCard
          title="Grille / register face velocity"
          hint="Check whether a return or transfer grille can pass the CFM quietly."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Airflow">
              <NumberInput
                value={ducts.grilleCfm}
                onChange={(grilleCfm) => onChange({ ...ducts, grilleCfm })}
                suffix="CFM"
              />
            </Field>
            <Field label="Face width">
              <NumberInput
                value={ducts.grilleWidth}
                onChange={(grilleWidth) => onChange({ ...ducts, grilleWidth })}
                suffix="in"
              />
            </Field>
            <Field label="Face height">
              <NumberInput
                value={ducts.grilleHeight}
                onChange={(grilleHeight) => onChange({ ...ducts, grilleHeight })}
                suffix="in"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Free area %">
              <NumberInput
                value={ducts.grilleFreePercent}
                onChange={(grilleFreePercent) => onChange({ ...ducts, grilleFreePercent })}
                suffix="%"
                min={MIN_LOUVER_PERCENT}
                placeholder="75"
              />
            </Field>
            <Field label="Target face velocity">
              <NumberInput
                value={ducts.grilleFaceFpm}
                onChange={(grilleFaceFpm) => onChange({ ...ducts, grilleFaceFpm })}
                suffix="fpm"
                placeholder="400"
              />
            </Field>
          </div>
        </SectionCard>
      ) : null}

      {ducts.mode === "whole-house" ? (
        <SectionCard
          title="Whole-house mechanical ventilation"
          hint="Fresh outdoor air for occupants (NCRC M1507.3.3 / IRC M1505.4.3). Not combustion air."
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Conditioned floor area">
              <NumberInput
                value={ducts.houseArea}
                onChange={(houseArea) => onChange({ ...ducts, houseArea })}
                suffix="ft²"
                placeholder="e.g. 2000"
              />
            </Field>
            <Field label="Bedrooms">
              <NumberInput
                value={ducts.houseBedrooms}
                onChange={(houseBedrooms) => onChange({ ...ducts, houseBedrooms })}
                step="1"
                placeholder="3"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Fan run-time schedule">
              <SelectInput
                value={ducts.houseRunId}
                onChange={(houseRunId) => onChange({ ...ducts, houseRunId })}
              >
                {RUN_TIME_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Installed fan CFM (optional)">
              <NumberInput
                value={ducts.houseFanCfm}
                onChange={(houseFanCfm) => onChange({ ...ducts, houseFanCfm })}
                suffix="CFM"
              />
            </Field>
          </div>

          <label className="flex min-h-11 items-start gap-3 rounded-lg border border-line bg-paper/50 p-3">
            <input
              type="checkbox"
              checked={ducts.houseBalanced}
              onChange={(e) => onChange({ ...ducts, houseBalanced: e.target.checked })}
              className="mt-0.5 size-5 shrink-0 accent-navy"
            />
            <span className="text-sm leading-snug text-foreground">
              <strong className="text-navy">Balanced-system credit (30%):</strong> balanced supply &amp; exhaust ducted to each bedroom plus a main living space.
            </span>
          </label>
        </SectionCard>
      ) : null}

      {ducts.mode === "local" ? (
        <SectionCard
          title="Local exhaust minimums"
          hint="Code minimum kitchen (100/25 CFM) and bath (50/20 CFM) exhaust rates (NCRC M1507.4 / IRC M1505.4.4)."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Room">
              <SelectInput
                value={ducts.localRoom}
                onChange={(val) => onChange({ ...ducts, localRoom: val as "kitchen" | "bath" })}
              >
                <option value="kitchen">Kitchen</option>
                <option value="bath">Bath</option>
              </SelectInput>
            </Field>
            <Field label="Mode">
              <SelectInput
                value={ducts.localMode}
                onChange={(val) =>
                  onChange({ ...ducts, localMode: val as "intermittent" | "continuous" })
                }
              >
                <option value="intermittent">Intermittent</option>
                <option value="continuous">Continuous</option>
              </SelectInput>
            </Field>
            <Field label="Fan CFM (optional)">
              <NumberInput
                value={ducts.localFanCfm}
                onChange={(localFanCfm) => onChange({ ...ducts, localFanCfm })}
                suffix="CFM"
              />
            </Field>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
