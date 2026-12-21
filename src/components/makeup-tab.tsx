import { Plus, Trash2 } from "lucide-react";
import { Field, NumberInput, SectionCard, SelectInput } from "@/components/fields";
import { Button } from "@/components/ui/button";
import { MIN_LOUVER_PERCENT } from "@/lib/calc";
import { EXHAUST_PRESETS, findExhaustPreset } from "@/lib/presets";
import { createExhaustFromPreset } from "@/lib/state";
import type { ClosetLouverType, ExhaustRow, MakeupCodeBook, MakeupState } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXHAUST_GROUPS = [...new Set(EXHAUST_PRESETS.map((p) => p.group))];

export function MakeupTab({
  makeup,
  onChange,
}: {
  makeup: MakeupState;
  onChange: (next: MakeupState) => void;
}) {
  function addRow(presetId = "hood") {
    onChange({
      ...makeup,
      rows: [...makeup.rows, createExhaustFromPreset(presetId)],
    });
  }

  function updateRow(id: string, patch: Partial<ExhaustRow>) {
    onChange({
      ...makeup,
      rows: makeup.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  }

  function changePreset(row: ExhaustRow, presetId: string) {
    const preset = findExhaustPreset(presetId);
    updateRow(row.id, {
      presetId: preset.id,
      kind: preset.kind,
      name: preset.id === "other" ? "" : preset.label,
    });
  }

  function removeRow(id: string) {
    onChange({
      ...makeup,
      rows: makeup.rows.filter((r) => r.id !== id),
    });
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Code mode & house appliances"
        hint="NC currently enforces the 2018 NC Residential Code (M1503.4). Switch to Model 2024 only for future reference."
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Makeup air code book">
          {(
            [
              {
                id: "nc-2018",
                title: "NC 2018 (Current)",
                desc: "Exhaust above 400 CFM (or above 600 if all-sealed). NCRC M1503.4",
              },
              {
                id: "model-2024",
                title: "Model IRC 2024 (Future)",
                desc: "Full exhaust over 400 CFM. NC 2024 not before May 1, 2027.",
              },
            ] as { id: MakeupCodeBook; title: string; desc: string }[]
          ).map((opt) => {
            const active = makeup.codeBook === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange({ ...makeup, codeBook: opt.id })}
                className={cn(
                  "min-h-11 rounded-xl border p-3 text-left transition",
                  active
                    ? "border-navy bg-navy text-cream shadow-sm"
                    : "border-line bg-paper/60 text-foreground hover:bg-surface-2",
                )}
              >
                <div className="text-sm font-bold">{opt.title}</div>
                <div className={cn("mt-0.5 text-xs leading-snug", active ? "text-cream/80" : "text-muted-foreground")}>
                  {opt.desc}
                </div>
              </button>
            );
          })}
        </div>

        <label className="flex min-h-11 items-start gap-3 rounded-lg border border-line bg-paper/50 p-3">
          <input
            type="checkbox"
            checked={makeup.sealedOnly}
            onChange={(e) => onChange({ ...makeup, sealedOnly: e.target.checked })}
            className="mt-0.5 size-5 shrink-0 accent-navy"
          />
          <span className="text-sm leading-snug text-foreground">
            <strong className="text-navy">All-sealed / electric house:</strong> every appliance is direct-vent, power-vent, unvented, or electric (no atmospheric / draft-hood appliances).
            {makeup.codeBook === "nc-2018" ? (
              <span className="block text-xs text-muted-foreground mt-0.5">
                Under NC 2018 M1503.4, this raises the makeup threshold from 400 to 600 CFM (exhaust above 600).
              </span>
            ) : (
              <span className="block text-xs text-muted-foreground mt-0.5">
                Under Model IRC 2024 M1503.6, the residential natural-draft exception applies.
              </span>
            )}
          </span>
        </label>
      </SectionCard>

      <SectionCard
        title="Exhaust fans that can run together"
        hint="Enter rated CFM on high. Multiple hoods add together."
        action={
          <Button type="button" variant="accent" size="sm" onClick={() => addRow("hood")}>
            <Plus className="size-4" />
            Add exhaust
          </Button>
        }
      >
        {makeup.rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line bg-paper/40 p-4 text-center space-y-2.5">
            <p className="text-sm text-muted-foreground">
              Add a range hood, second hood, closet dryer, or custom exhaust fan.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => addRow("hood")}>
                + Range hood
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => addRow("dryer-closet")}>
                + Closet dryer
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {makeup.rows.map((row) => (
              <div
                key={row.id}
                className="rounded-lg border border-line bg-paper/50 p-3 space-y-2.5"
              >
                <div className="flex items-start gap-2">
                  <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                    <Field label="Exhaust type">
                      <SelectInput
                        value={row.presetId}
                        onChange={(val) => changePreset(row, val)}
                      >
                        {EXHAUST_GROUPS.map((grp) => (
                          <optgroup key={grp} label={grp}>
                            {EXHAUST_PRESETS.filter((p) => p.group === grp).map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </SelectInput>
                    </Field>
                    <Field label="Rated CFM (high)">
                      <NumberInput
                        value={row.cfm}
                        onChange={(cfm) => updateRow(row.id, { cfm })}
                        suffix="CFM"
                        placeholder="e.g. 600"
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="mt-5 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-bg hover:text-danger"
                    aria-label={`Remove ${row.name || "exhaust row"}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                {row.presetId === "other" ? (
                  <Field label="Custom fan name">
                    <input
                      type="text"
                      value={row.name}
                      placeholder="e.g. Shop exhaust fan"
                      onChange={(e) => updateRow(row.id, { name: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 py-2 text-base font-medium text-foreground focus:border-navy focus:outline-none focus:ring-2 focus:ring-orange/40"
                    />
                  </Field>
                ) : null}

                {row.kind === "bath" ? (
                  <Field label="Bath fan schedule">
                    <SelectInput
                      value={row.bathMode ?? "intermittent"}
                      onChange={(val) =>
                        updateRow(row.id, { bathMode: val as "intermittent" | "continuous" })
                      }
                    >
                      <option value="intermittent">Intermittent (50 CFM min)</option>
                      <option value="continuous">Continuous (20 CFM min)</option>
                    </SelectInput>
                  </Field>
                ) : null}

                {row.kind === "dryer-closet" ? (
                  <div className="rounded-lg border border-line/80 bg-cream/80 p-2.5 space-y-2">
                    <p className="text-xs font-semibold text-navy">
                      Closet door opening check (100 in² free area min — NC Fuel Gas 614.6)
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <Field label="Grille width">
                        <NumberInput
                          value={row.doorWidth ?? 0}
                          onChange={(doorWidth) => updateRow(row.id, { doorWidth })}
                          suffix="in"
                        />
                      </Field>
                      <Field label="Grille height">
                        <NumberInput
                          value={row.doorHeight ?? 0}
                          onChange={(doorHeight) => updateRow(row.id, { doorHeight })}
                          suffix="in"
                        />
                      </Field>
                      <Field label="Louver free area" className="col-span-2 sm:col-span-1">
                        <SelectInput
                          value={row.doorLouver ?? "metal"}
                          onChange={(val) =>
                            updateRow(row.id, { doorLouver: val as ClosetLouverType })
                          }
                        >
                          <option value="metal">Metal (75% free)</option>
                          <option value="wood">Wood (25% free)</option>
                          <option value="open">Open cutout (100%)</option>
                          <option value="custom">Custom %</option>
                        </SelectInput>
                      </Field>
                    </div>
                    {row.doorLouver === "custom" ? (
                      <Field label="Custom door louver free area (%)">
                        <NumberInput
                          value={row.doorLouverPercent ?? 75}
                          onChange={(doorLouverPercent) =>
                            updateRow(row.id, { doorLouverPercent })
                          }
                          suffix="%"
                          min={MIN_LOUVER_PERCENT}
                        />
                      </Field>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Makeup air being provided & duct speed"
        hint="If you already have a makeup damper/fan planned, enter its CFM to check coverage right in the top banner."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Makeup air provided (optional)">
            <NumberInput
              value={makeup.providedCfm}
              onChange={(providedCfm) => onChange({ ...makeup, providedCfm })}
              suffix="CFM"
              placeholder="e.g. 250"
            />
          </Field>
          <Field label="Makeup duct design speed">
            <NumberInput
              value={makeup.ductVelocity}
              onChange={(ductVelocity) => onChange({ ...makeup, ductVelocity })}
              suffix="fpm"
              placeholder="500"
            />
          </Field>
        </div>
      </SectionCard>
    </div>
  );
}
