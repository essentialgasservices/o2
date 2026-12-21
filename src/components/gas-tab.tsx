import { Plus, Trash2 } from "lucide-react";
import { Field, NumberInput, SectionCard, SelectInput } from "@/components/fields";
import { Button } from "@/components/ui/button";
import { MIN_LOUVER_PERCENT } from "@/lib/calc";
import {
  APPLIANCE_PRESETS,
  VENT_OPTIONS,
  findAppliancePreset,
  resolveApplianceBtu,
} from "@/lib/presets";
import { createApplianceFromPreset, createBlankRoom } from "@/lib/state";
import type { GasAppliance, GasState, LouverType, SpaceRoom, VentType } from "@/lib/types";

const PRESET_GROUPS = [...new Set(APPLIANCE_PRESETS.map((p) => p.group))];

export function GasTab({
  gas,
  onChange,
}: {
  gas: GasState;
  onChange: (next: GasState) => void;
}) {
  function updateRoom(id: string, patch: Partial<SpaceRoom>) {
    onChange({
      ...gas,
      spaces: gas.spaces.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  }

  function addConnectedRoom() {
    const num = gas.spaces.length;
    onChange({
      ...gas,
      spaces: [...gas.spaces, createBlankRoom(`Connected room ${num}`)],
    });
  }

  function removeRoom(id: string) {
    if (gas.spaces.length <= 1) return;
    onChange({
      ...gas,
      spaces: gas.spaces.filter((r) => r.id !== id),
    });
  }

  function addAppliance() {
    onChange({
      ...gas,
      appliances: [...gas.appliances, createApplianceFromPreset("storage-wh")],
    });
  }

  function updateAppliance(id: string, patch: Partial<GasAppliance>) {
    onChange({
      ...gas,
      appliances: gas.appliances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  }

  function changePreset(app: GasAppliance, presetId: string) {
    const preset = findAppliancePreset(presetId);
    const defSize = preset.sizes.find((s) => s.id === preset.defaultSize) ?? preset.sizes[0]!;
    updateAppliance(app.id, {
      presetId: preset.id,
      sizeId: defSize.id,
      name: preset.id === "custom" ? "" : preset.label,
      btu: defSize.btu,
      vent: preset.defaultVent,
    });
  }

  function changeSize(app: GasAppliance, sizeId: string) {
    const btu = resolveApplianceBtu(app.presetId, sizeId, app.btu);
    updateAppliance(app.id, { sizeId, btu });
  }

  function removeAppliance(id: string) {
    onChange({
      ...gas,
      appliances: gas.appliances.filter((a) => a.id !== id),
    });
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="Room volume"
        hint="Enter the appliance room dimensions. Add connected rooms only if they have permanent openings (a closable door does not count)."
        action={
          <Button type="button" variant="secondary" size="sm" onClick={addConnectedRoom}>
            <Plus className="size-4" />
            Add connected room
          </Button>
        }
      >
        {gas.spaces.map((room, idx) => (
          <div
            key={room.id}
            className="rounded-lg border border-line bg-paper/50 p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={room.name}
                aria-label={`Room ${idx + 1} name`}
                placeholder={idx === 0 ? "Appliance room" : "Connected room"}
                onChange={(e) => updateRoom(room.id, { name: e.target.value })}
                className="min-h-11 flex-1 rounded-lg border border-line bg-cream px-3 py-1.5 text-base font-semibold text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-orange/40"
              />
              {idx > 0 ? (
                <button
                  type="button"
                  onClick={() => removeRoom(room.id)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-bg hover:text-danger"
                  aria-label={`Remove ${room.name || "connected room"}`}
                >
                  <Trash2 className="size-4" />
                </button>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Length">
                <NumberInput
                  value={room.length}
                  onChange={(length) => updateRoom(room.id, { length })}
                  suffix="ft"
                  ariaLabel="Room length in feet"
                />
              </Field>
              <Field label="Width">
                <NumberInput
                  value={room.width}
                  onChange={(width) => updateRoom(room.id, { width })}
                  suffix="ft"
                  ariaLabel="Room width in feet"
                />
              </Field>
              <Field label="Height">
                <NumberInput
                  value={room.height}
                  onChange={(height) => updateRoom(room.id, { height })}
                  suffix="ft"
                  ariaLabel="Room height in feet"
                />
              </Field>
            </div>
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Gas equipment"
        hint="Add every fuel-burning appliance in the space. Direct-vent / sealed units stay on the list without counting against room volume."
        action={
          <Button type="button" variant="accent" size="sm" onClick={addAppliance}>
            <Plus className="size-4" />
            Add equipment
          </Button>
        }
      >
        {gas.appliances.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-paper/40 p-4 text-center text-sm text-muted-foreground">
            No equipment added yet. Tap <strong>Add equipment</strong> to add a furnace, water heater, tankless, dryer, or vent-free heater.
          </p>
        ) : (
          <div className="space-y-3">
            {gas.appliances.map((app) => {
              const preset = findAppliancePreset(app.presetId);
              const isCustomSize = app.sizeId === "custom" || preset.id === "custom";
              return (
                <div
                  key={app.id}
                  className="rounded-lg border border-line bg-paper/50 p-3 space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 space-y-2">
                      <Field label="Equipment">
                        <SelectInput
                          value={app.presetId}
                          onChange={(val) => changePreset(app, val)}
                        >
                          {PRESET_GROUPS.map((grp) => (
                            <optgroup key={grp} label={grp}>
                              {APPLIANCE_PRESETS.filter((p) => p.group === grp).map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.label}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </SelectInput>
                      </Field>
                      {preset.id === "custom" ? (
                        <Field label="Name">
                          <input
                            type="text"
                            value={app.name}
                            placeholder="e.g. Garage tube heater"
                            onChange={(e) => updateAppliance(app.id, { name: e.target.value })}
                            className="min-h-11 w-full rounded-lg border border-line bg-cream px-3 py-2 text-base font-medium text-foreground focus:border-navy focus:outline-none focus:ring-2 focus:ring-orange/40"
                          />
                        </Field>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAppliance(app.id)}
                      className="mt-5 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-bg hover:text-danger"
                      aria-label={`Remove ${app.name || "appliance"}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Field label="Input (Btu/h)">
                      {preset.id === "custom" ? (
                        <NumberInput
                          value={app.btu}
                          onChange={(btu) => updateAppliance(app.id, { btu })}
                          suffix="Btu/h"
                          step="1000"
                        />
                      ) : (
                        <div className="space-y-2">
                          <SelectInput
                            value={app.sizeId}
                            onChange={(val) => changeSize(app, val)}
                          >
                            {preset.sizes.map((sz) => (
                              <option key={sz.id} value={sz.id}>
                                {sz.label}
                              </option>
                            ))}
                          </SelectInput>
                          {isCustomSize ? (
                            <NumberInput
                              value={app.btu}
                              onChange={(btu) => updateAppliance(app.id, { btu })}
                              suffix="Btu/h"
                              step="1000"
                            />
                          ) : null}
                        </div>
                      )}
                    </Field>

                    <Field label="Combustion air / vent type">
                      <SelectInput
                        value={app.vent}
                        onChange={(val) => updateAppliance(app.id, { vent: val as VentType })}
                      >
                        {VENT_OPTIONS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label}
                          </option>
                        ))}
                      </SelectInput>
                    </Field>
                  </div>

                  {app.presetId === "tankless" && app.vent === "direct-vent" ? (
                    <p className="text-xs text-muted-foreground">
                      Tankless defaults to <strong>Direct vent</strong> (sealed combustion). Switch to <strong>Fan-assisted, uses room air</strong> if this unit pulls indoor air.
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Infiltration, louvers & vent connectors"
        hint="Optional settings for tight homes (blower-door ACH < 0.40), grille louvers, and single high opening."
      >
        <div className="rounded-lg border border-line bg-paper/50 p-3 space-y-2.5">
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={gas.achKnown}
              onChange={(e) => onChange({ ...gas, achKnown: e.target.checked })}
              className="size-5 accent-navy"
            />
            <span className="text-sm font-semibold text-navy">
              I know the home&apos;s blower-door ACH (KAIR method when &lt; 0.40)
            </span>
          </label>
          {gas.achKnown ? (
            <div className="space-y-1.5">
              <Field label="Known infiltration rate (ACH)">
                <NumberInput
                  value={gas.ach}
                  onChange={(ach) => onChange({ ...gas, ach })}
                  suffix="ACH"
                  placeholder="0.35"
                  step="0.01"
                />
              </Field>
              {!(gas.ach > 0) ? (
                <p className="text-xs font-medium text-warn">
                  Enter an ACH greater than 0 (for example 0.35) to run KAIR — otherwise O₂ uses the standard 50 ft³ method.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Outdoor opening louver">
            <SelectInput
              value={gas.louver}
              onChange={(val) => onChange({ ...gas, louver: val as LouverType })}
            >
              <option value="metal">Metal louver (75% free)</option>
              <option value="wood">Wood louver (25% free)</option>
              <option value="none">No louver (100% free)</option>
              <option value="custom">Custom stamped free-area %</option>
            </SelectInput>
          </Field>

          <Field label="Total vent-connector area (optional)">
            <NumberInput
              value={gas.ventConnectors}
              onChange={(ventConnectors) => onChange({ ...gas, ventConnectors })}
              suffix="in²"
              placeholder="For 1 high opening"
            />
          </Field>
        </div>

        {gas.louver === "custom" ? (
          <div className="space-y-1">
            <Field label="Stamped louver free area (%)">
              <NumberInput
                value={gas.louverPercent}
                onChange={(louverPercent) => onChange({ ...gas, louverPercent })}
                suffix="%"
                min={MIN_LOUVER_PERCENT}
                placeholder="75"
              />
            </Field>
            {gas.louverPercent > 0 && gas.louverPercent < MIN_LOUVER_PERCENT ? (
              <p className="text-xs font-medium text-warn">
                Minimum custom free area is {MIN_LOUVER_PERCENT}% (values below {MIN_LOUVER_PERCENT}% are clamped to {MIN_LOUVER_PERCENT}%).
              </p>
            ) : null}
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
