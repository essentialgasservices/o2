export type TabId = "gas" | "makeup" | "ducts";

export type ReadoutStatus = "idle" | "ok" | "tight" | "short";

export interface ReadoutStat {
  label: string;
  value: string;
}

export interface ReadoutAction {
  title: string;
  figure: string;
  detail: string;
}

export interface Readout {
  status: ReadoutStatus;
  hero: string;
  caption: string;
  verdict: string;
  usedPercent: number | null;
  stats: ReadoutStat[];
  actions: ReadoutAction[];
  formulas: string[];
  /** True when the tab has meaningful user input (used to decide whether to include it in the PDF). */
  hasContent?: boolean;
}

/* ── Gas (Combustion Air) ───────────────────────────────────────────────── */

export type VentType =
  | "atmospheric"
  | "unvented"
  | "fan-assisted"
  | "power-vent"
  | "direct-vent";

export type LouverType = "metal" | "wood" | "none" | "custom";

export interface SpaceRoom {
  id: string;
  name: string;
  length: number;
  width: number;
  height: number;
}

export interface GasAppliance {
  id: string;
  presetId: string;
  sizeId: string;
  name: string;
  btu: number;
  vent: VentType;
}

export interface GasState {
  spaces: SpaceRoom[];
  appliances: GasAppliance[];
  achKnown: boolean;
  ach: number;
  louver: LouverType;
  louverPercent: number;
  ventConnectors: number;
}

/* ── Makeup Air ─────────────────────────────────────────────────────────── */

export type MakeupCodeBook = "nc-2018" | "model-2024";

export type ExhaustKind =
  | "hood"
  | "downdraft"
  | "commercial"
  | "dryer-closet"
  | "dryer-open"
  | "bath"
  | "other";

export type ClosetLouverType = "metal" | "wood" | "open" | "custom";

export interface ExhaustRow {
  id: string;
  presetId: string;
  name: string;
  kind: ExhaustKind;
  cfm: number;
  bathMode?: "intermittent" | "continuous";
  /** Closet dryer door opening face width (in) */
  doorWidth?: number;
  /** Closet dryer door opening face height (in) */
  doorHeight?: number;
  /** Closet dryer door louver type */
  doorLouver?: ClosetLouverType;
  /** Custom free-area % when doorLouver === "custom" */
  doorLouverPercent?: number;
}

export interface MakeupState {
  codeBook: MakeupCodeBook;
  /** True when ALL appliances in the home are direct-vent, power-vent, unvented, or electric (no atmospheric / draft-hood appliances). */
  sealedOnly: boolean;
  rows: ExhaustRow[];
  providedCfm: number;
  ductVelocity: number;
}

/* ── Ducts & Ventilation ────────────────────────────────────────────────── */

export type DuctSubMode = "duct" | "grille" | "whole-house" | "local";

export type ExistingDuctShape = "none" | "round" | "rect";

export interface DuctState {
  mode: DuctSubMode;
  jobId: string;
  cfm: number;
  existingShape: ExistingDuctShape;
  existingDia: number;
  existingWidth: number;
  existingHeight: number;
  grilleCfm: number;
  grilleWidth: number;
  grilleHeight: number;
  grilleFreePercent: number;
  grilleFaceFpm: number;
  houseArea: number;
  houseBedrooms: number;
  houseRunId: string;
  houseBalanced: boolean;
  houseFanCfm: number;
  localRoom: "kitchen" | "bath";
  localMode: "intermittent" | "continuous";
  localFanCfm: number;
}

export interface AppState {
  tab: TabId;
  jobName: string;
  gas: GasState;
  makeup: MakeupState;
  ducts: DuctState;
}
