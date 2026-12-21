import { findAppliancePreset, findExhaustPreset } from "./presets";
import type { AppState, ExhaustRow, GasAppliance, SpaceRoom } from "./types";

export const STORAGE_KEY = "egs-o2-state-v1";

let seq = 1;
export function makeId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

export function createBlankRoom(name = "Connected room"): SpaceRoom {
  // Always start blank (0 = rendered as empty input) so connected rooms never silently add 2,560 ft³.
  return { id: makeId("room"), name, length: 0, width: 0, height: 0 };
}

export function createApplianceFromPreset(presetId = "storage-wh"): GasAppliance {
  const preset = findAppliancePreset(presetId);
  const size = preset.sizes.find((s) => s.id === preset.defaultSize) ?? preset.sizes[0]!;
  return {
    id: makeId("app"),
    presetId: preset.id,
    sizeId: size.id,
    name: preset.id === "custom" ? "" : preset.label,
    btu: size.btu,
    vent: preset.defaultVent,
  };
}

export function createExhaustFromPreset(presetId = "hood"): ExhaustRow {
  const preset = findExhaustPreset(presetId);
  return {
    id: makeId("ex"),
    presetId: preset.id,
    name: preset.id === "other" ? "" : preset.label,
    kind: preset.kind,
    cfm: preset.cfm,
    bathMode: "intermittent",
    doorWidth: 0,
    doorHeight: 0,
    doorLouver: "metal",
    doorLouverPercent: 75,
  };
}

export function createDefaultState(): AppState {
  return {
    tab: "gas",
    jobName: "",
    gas: {
      spaces: [{ id: "room-main", name: "Appliance room", length: 0, width: 0, height: 0 }],
      appliances: [],
      achKnown: false,
      ach: 0,
      louver: "metal",
      louverPercent: 75,
      ventConnectors: 0,
    },
    makeup: {
      codeBook: "nc-2018",
      sealedOnly: false,
      rows: [],
      providedCfm: 0,
      ductVelocity: 500,
    },
    ducts: {
      mode: "duct",
      jobId: "supply-branch",
      cfm: 0,
      existingShape: "none",
      existingDia: 0,
      existingWidth: 0,
      existingHeight: 0,
      grilleCfm: 0,
      grilleWidth: 0,
      grilleHeight: 0,
      grilleFreePercent: 75,
      grilleFaceFpm: 400,
      houseArea: 0,
      houseBedrooms: 3,
      houseRunId: "100",
      houseBalanced: false,
      houseFanCfm: 0,
      localRoom: "kitchen",
      localMode: "intermittent",
      localFanCfm: 0,
    },
  };
}

export function loadState(): AppState {
  const def = createDefaultState();
  if (typeof window === "undefined") return def;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      tab: parsed.tab === "makeup" || parsed.tab === "ducts" ? parsed.tab : "gas",
      jobName: typeof parsed.jobName === "string" ? parsed.jobName : "",
      gas: { ...def.gas, ...(parsed.gas ?? {}) },
      makeup: { ...def.makeup, ...(parsed.makeup ?? {}) },
      ducts: { ...def.ducts, ...(parsed.ducts ?? {}) },
    };
  } catch {
    return def;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
}
