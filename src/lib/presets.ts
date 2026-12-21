import type { ExhaustKind, VentType } from "./types";

export const TRADE_DIAMETERS = [
  3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 36,
] as const;

export interface DuctJob {
  id: string;
  label: string;
  design: number;
  max: number;
}

export const DUCT_JOBS: readonly DuctJob[] = [
  { id: "supply-branch", label: "Supply branch", design: 600, max: 700 },
  { id: "supply-trunk", label: "Supply trunk", design: 800, max: 900 },
  { id: "return-branch", label: "Return branch", design: 500, max: 600 },
  { id: "return-trunk", label: "Return trunk", design: 600, max: 700 },
  { id: "transfer", label: "Transfer / jumper duct", design: 300, max: 400 },
  { id: "makeup", label: "Makeup or outdoor-air duct", design: 500, max: 600 },
  { id: "flex-branch", label: "Flex supply branch", design: 500, max: 600 },
];

export const RECT_SIZES: readonly [number, number][] = [
  [4, 8],
  [4, 10],
  [4, 12],
  [6, 6],
  [6, 8],
  [6, 10],
  [6, 12],
  [6, 14],
  [8, 8],
  [8, 10],
  [8, 12],
  [8, 14],
  [8, 16],
  [8, 20],
  [8, 24],
  [10, 10],
  [10, 12],
  [10, 14],
  [10, 16],
  [10, 20],
  [12, 12],
  [12, 16],
  [12, 20],
  [12, 24],
  [14, 14],
  [14, 20],
  [16, 16],
  [16, 20],
  [20, 20],
];

export const TONNAGE_QUICK_CFM = [
  { tons: "1.5T", cfm: 600 },
  { tons: "2T", cfm: 800 },
  { tons: "2.5T", cfm: 1000 },
  { tons: "3T", cfm: 1200 },
  { tons: "3.5T", cfm: 1400 },
  { tons: "4T", cfm: 1600 },
  { tons: "5T", cfm: 2000 },
] as const;

export interface RunTimeOption {
  id: string;
  label: string;
  factor: number;
}

export const RUN_TIME_OPTIONS: readonly RunTimeOption[] = [
  { id: "100", label: "Continuous (100%)", factor: 1 },
  { id: "75", label: "On 75% of every 4 hours", factor: 1.3 },
  { id: "66", label: "On 66% of every 4 hours", factor: 1.5 },
  { id: "50", label: "On 50% of every 4 hours", factor: 2 },
  { id: "33", label: "On 33% of every 4 hours", factor: 3 },
  { id: "25", label: "On 25% of every 4 hours", factor: 4 },
];

export interface ApplianceSizeOption {
  id: string;
  label: string;
  btu: number;
}

export interface AppliancePreset {
  id: string;
  label: string;
  group: string;
  sizes: ApplianceSizeOption[];
  defaultSize: string;
  defaultVent: VentType;
}

function makeSizes(nums: number[]): ApplianceSizeOption[] {
  return [
    ...nums.map((n) => ({
      id: String(n),
      label: `${n.toLocaleString("en-US")} Btu/h`,
      btu: n,
    })),
    { id: "custom", label: "Custom Btu/h", btu: 0 },
  ];
}

export const APPLIANCE_PRESETS: readonly AppliancePreset[] = [
  {
    id: "tankless",
    label: "Tankless water heater",
    group: "Water heating",
    sizes: makeSizes([120000, 160000, 180000, 199000]),
    defaultSize: "199000",
    // Default to direct-vent (sealed combustion) so sealed tankless units don't look wildly short;
    // switch to fan-assisted if the unit draws indoor room air.
    defaultVent: "direct-vent",
  },
  {
    id: "storage-wh",
    label: "Storage water heater",
    group: "Water heating",
    sizes: makeSizes([30000, 36000, 40000, 50000, 75000, 100000]),
    defaultSize: "40000",
    defaultVent: "atmospheric",
  },
  {
    id: "combi",
    label: "Combi boiler",
    group: "Water heating",
    sizes: makeSizes([120000, 150000, 180000, 199000]),
    defaultSize: "180000",
    defaultVent: "direct-vent",
  },
  {
    id: "commercial-wh",
    label: "Commercial water heater",
    group: "Water heating",
    sizes: makeSizes([125000, 199000, 250000, 400000]),
    defaultSize: "199000",
    defaultVent: "fan-assisted",
  },
  {
    id: "furnace-80",
    label: "Furnace, 80% inducer",
    group: "Heat",
    sizes: makeSizes([40000, 60000, 80000, 100000, 120000, 140000]),
    defaultSize: "80000",
    defaultVent: "fan-assisted",
  },
  {
    id: "furnace-draft",
    label: "Furnace, draft hood",
    group: "Heat",
    sizes: makeSizes([45000, 60000, 80000, 100000, 120000]),
    defaultSize: "80000",
    defaultVent: "atmospheric",
  },
  {
    id: "furnace-90",
    label: "Furnace, 90%+ sealed",
    group: "Heat",
    sizes: makeSizes([40000, 60000, 80000, 100000, 120000]),
    defaultSize: "80000",
    defaultVent: "direct-vent",
  },
  {
    id: "boiler",
    label: "Boiler",
    group: "Heat",
    sizes: makeSizes([75000, 100000, 150000, 200000, 299000]),
    defaultSize: "150000",
    defaultVent: "fan-assisted",
  },
  {
    id: "unit-heater",
    label: "Unit / garage heater",
    group: "Heat",
    sizes: makeSizes([30000, 45000, 60000, 75000, 100000]),
    defaultSize: "45000",
    defaultVent: "atmospheric",
  },
  {
    id: "floor-furnace",
    label: "Floor furnace",
    group: "Heat",
    sizes: makeSizes([30000, 45000, 60000]),
    defaultSize: "45000",
    defaultVent: "atmospheric",
  },
  {
    id: "room-heater",
    label: "Vented room heater",
    group: "Heat",
    sizes: makeSizes([15000, 25000, 35000, 50000]),
    defaultSize: "25000",
    defaultVent: "atmospheric",
  },
  {
    id: "wall-furnace",
    label: "Wall furnace",
    group: "Heat",
    sizes: makeSizes([25000, 35000, 50000]),
    defaultSize: "35000",
    defaultVent: "atmospheric",
  },
  {
    id: "direct-vent-wall",
    label: "Direct-vent wall furnace",
    group: "Heat",
    sizes: makeSizes([14000, 22000, 30000, 40000]),
    defaultSize: "22000",
    defaultVent: "direct-vent",
  },
  {
    id: "infrared",
    label: "Infrared / radiant heater",
    group: "Heat",
    sizes: makeSizes([30000, 50000, 80000, 100000, 150000]),
    defaultSize: "50000",
    defaultVent: "atmospheric",
  },
  {
    id: "ventfree-wall",
    label: "Vent-free wall heater",
    group: "Unvented",
    sizes: makeSizes([6000, 10000, 18000, 20000, 30000]),
    defaultSize: "30000",
    defaultVent: "unvented",
  },
  {
    id: "ventfree-blue",
    label: "Vent-free blue flame heater",
    group: "Unvented",
    sizes: makeSizes([10000, 20000, 30000]),
    defaultSize: "20000",
    defaultVent: "unvented",
  },
  {
    id: "ventfree-fireplace",
    label: "Vent-free fireplace / gas log",
    group: "Unvented",
    sizes: makeSizes([18000, 20000, 26000, 32000, 40000]),
    defaultSize: "32000",
    defaultVent: "unvented",
  },
  {
    id: "dryer",
    label: "Gas clothes dryer",
    group: "Laundry & kitchen",
    sizes: makeSizes([20000, 22000, 35000]),
    defaultSize: "22000",
    defaultVent: "atmospheric",
  },
  {
    id: "range",
    label: "Gas range / cooktop",
    group: "Laundry & kitchen",
    sizes: makeSizes([40000, 55000, 65000]),
    defaultSize: "65000",
    defaultVent: "atmospheric",
  },
  {
    id: "oven",
    label: "Gas oven",
    group: "Laundry & kitchen",
    sizes: makeSizes([16000, 18000, 22000]),
    defaultSize: "18000",
    defaultVent: "atmospheric",
  },
  {
    id: "fireplace",
    label: "Vented fireplace / gas log",
    group: "Hearth",
    sizes: makeSizes([20000, 30000, 40000, 60000]),
    defaultSize: "40000",
    defaultVent: "atmospheric",
  },
  {
    id: "fireplace-dv",
    label: "Direct-vent fireplace",
    group: "Hearth",
    sizes: makeSizes([20000, 30000, 40000]),
    defaultSize: "30000",
    defaultVent: "direct-vent",
  },
  {
    id: "pool",
    label: "Pool / spa heater",
    group: "Other",
    sizes: makeSizes([150000, 200000, 250000, 400000]),
    defaultSize: "250000",
    defaultVent: "fan-assisted",
  },
  {
    id: "generator",
    label: "Standby generator",
    group: "Other",
    sizes: makeSizes([100000, 150000, 200000]),
    defaultSize: "150000",
    defaultVent: "atmospheric",
  },
  {
    id: "gas-light",
    label: "Gas light / lantern",
    group: "Other",
    sizes: makeSizes([2000, 2500, 3000]),
    defaultSize: "2500",
    defaultVent: "atmospheric",
  },
  {
    id: "custom",
    label: "Blank — name it yourself",
    group: "Blank",
    sizes: [{ id: "custom", label: "Custom Btu/h", btu: 0 }],
    defaultSize: "custom",
    defaultVent: "atmospheric",
  },
];

export const VENT_OPTIONS: readonly { id: VentType; label: string }[] = [
  { id: "atmospheric", label: "Atmospheric / draft hood" },
  { id: "unvented", label: "Vent-free — burns in the room" },
  { id: "fan-assisted", label: "Fan-assisted, uses room air" },
  { id: "power-vent", label: "Power vent, uses room air" },
  { id: "direct-vent", label: "Direct vent / sealed — skip" },
];

export interface ExhaustPreset {
  id: string;
  label: string;
  group: string;
  kind: ExhaustKind;
  cfm: number;
}

export const EXHAUST_PRESETS: readonly ExhaustPreset[] = [
  { id: "hood", label: "Over-the-range hood", group: "Kitchen", kind: "hood", cfm: 0 },
  { id: "island", label: "Island hood", group: "Kitchen", kind: "hood", cfm: 0 },
  { id: "microwave", label: "Microwave hood", group: "Kitchen", kind: "hood", cfm: 0 },
  { id: "canopy", label: "Wall canopy hood", group: "Kitchen", kind: "hood", cfm: 0 },
  { id: "downdraft", label: "Downdraft cooktop", group: "Kitchen", kind: "downdraft", cfm: 0 },
  { id: "commercial", label: "Commercial kitchen hood", group: "Kitchen", kind: "commercial", cfm: 0 },
  { id: "dryer-closet", label: "Dryer in a closet", group: "Laundry", kind: "dryer-closet", cfm: 0 },
  { id: "dryer-open", label: "Dryer, open laundry", group: "Laundry", kind: "dryer-open", cfm: 0 },
  { id: "bath", label: "Bath exhaust fan", group: "Fans", kind: "bath", cfm: 0 },
  { id: "utility", label: "Utility or transfer fan", group: "Fans", kind: "other", cfm: 0 },
  { id: "other", label: "Blank — type it in", group: "Other", kind: "other", cfm: 0 },
];

export function findAppliancePreset(id: string): AppliancePreset {
  return APPLIANCE_PRESETS.find((p) => p.id === id) ?? APPLIANCE_PRESETS[0]!;
}

export function resolveApplianceBtu(presetId: string, sizeId: string, customBtu: number): number {
  const preset = findAppliancePreset(presetId);
  if (sizeId === "custom" || preset.id === "custom") {
    return customBtu > 0 ? customBtu : 0;
  }
  return preset.sizes.find((s) => s.id === sizeId)?.btu ?? customBtu;
}

export function findExhaustPreset(id: string): ExhaustPreset {
  return EXHAUST_PRESETS.find((p) => p.id === id) ?? EXHAUST_PRESETS[0]!;
}
