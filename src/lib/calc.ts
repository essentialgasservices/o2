import {
  DUCT_JOBS,
  RECT_SIZES,
  RUN_TIME_OPTIONS,
  TRADE_DIAMETERS,
} from "./presets";
import type {
  ClosetLouverType,
  DuctState,
  ExhaustRow,
  GasState,
  LouverType,
  MakeupState,
  Readout,
  ReadoutAction,
  ReadoutStat,
  ReadoutStatus,
  SpaceRoom,
  VentType,
} from "./types";

export const MIN_LOUVER_PERCENT = 5;

export function fmt(n: number, digits = 0): string {
  return Number.isFinite(n)
    ? n.toLocaleString("en-US", {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      })
    : "—";
}

export function fmtFixed(n: number, digits: number): string {
  if (!Number.isFinite(n)) return "—";
  const scale = 10 ** digits;
  return fmt(Math.round(n * scale) / scale, digits);
}

export function fmt1(n: number): string {
  return fmtFixed(n, 1);
}

export function fmt2(n: number): string {
  return fmtFixed(n, 2);
}

export function ceilInt(n: number): number {
  return !Number.isFinite(n) || n <= 0 ? 0 : Math.ceil(n - 1e-9);
}

/** Returns "an" for numbers whose spoken English starts with a vowel sound (8, 11, 18, 80-89, etc.). */
export function articleFor(n: number): "a" | "an" {
  const abs = Math.abs(Math.round(n));
  if (abs === 8 || abs === 11 || abs === 18) return "an";
  const s = String(abs);
  if (s.startsWith("8")) return "an";
  return "a";
}

export function roomVolume(room: Pick<SpaceRoom, "length" | "width" | "height">): number {
  const v = room.length * room.width * room.height;
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function roundDiameterFromSqIn(sqIn: number): number {
  return sqIn > 0 ? Math.sqrt((4 * sqIn) / Math.PI) : 0;
}

export function nextTradeDiameter(rawIn: number): number {
  if (!(rawIn > 0)) return 0;
  const minDia = Math.max(rawIn, 3);
  return TRADE_DIAMETERS.find((d) => d >= minDia - 1e-9) ?? Math.ceil(minDia);
}

export function roundVelocityFpm(cfm: number, diaIn: number): number {
  if (!(cfm > 0) || !(diaIn > 0)) return 0;
  const rFt = diaIn / 24;
  return cfm / (Math.PI * rFt * rFt);
}

export function rectVelocityFpm(cfm: number, widthIn: number, heightIn: number): number {
  if (!(cfm > 0) || !(widthIn > 0) || !(heightIn > 0)) return 0;
  return cfm / ((widthIn * heightIn) / 144);
}

/** Huebscher's equivalent round diameter for a rectangular duct (inches). */
export function rectEquivalentRound(widthIn: number, heightIn: number): number {
  if (!(widthIn > 0) || !(heightIn > 0)) return 0;
  return (1.3 * (widthIn * heightIn) ** 0.625) / (widthIn + heightIn) ** 0.25;
}

export function clampLouverPercent(pct: number): { clamped: number; wasLow: boolean } {
  if (!Number.isFinite(pct) || pct < MIN_LOUVER_PERCENT) {
    return { clamped: MIN_LOUVER_PERCENT, wasLow: true };
  }
  return { clamped: Math.min(100, pct), wasLow: false };
}

export function louverFactor(louver: LouverType, customPercent: number): {
  factor: number;
  percent: number;
  wasLow: boolean;
} {
  if (louver === "metal") return { factor: 0.75, percent: 75, wasLow: false };
  if (louver === "wood") return { factor: 0.25, percent: 25, wasLow: false };
  if (louver === "none") return { factor: 1, percent: 100, wasLow: false };
  const { clamped, wasLow } = clampLouverPercent(customPercent);
  return { factor: clamped / 100, percent: clamped, wasLow };
}

export function closetLouverFactor(
  louver: ClosetLouverType | undefined,
  customPercent: number | undefined,
): { factor: number; percent: number; label: string; wasLow: boolean } {
  const mode = louver ?? "metal";
  if (mode === "metal") return { factor: 0.75, percent: 75, label: "metal louver (75% free)", wasLow: false };
  if (mode === "wood") return { factor: 0.25, percent: 25, label: "wood louver (25% free)", wasLow: false };
  if (mode === "open") return { factor: 1, percent: 100, label: "open cutout / undercut (100% free)", wasLow: false };
  const { clamped, wasLow } = clampLouverPercent(customPercent ?? 0);
  return {
    factor: clamped / 100,
    percent: clamped,
    label: `custom louver (${fmt(clamped, 0)}% free)`,
    wasLow,
  };
}

export function statusFromPercent(pct: number): ReadoutStatus {
  if (!Number.isFinite(pct) || pct > 100) return "short";
  if (pct >= 90) return "tight";
  return "ok";
}

function ventBucket(vent: VentType): "skip" | "fan" | "other" {
  if (vent === "direct-vent") return "skip";
  if (vent === "atmospheric" || vent === "unvented") return "other";
  return "fan";
}

function idleReadout(
  hero: string,
  caption: string,
  verdict: string,
  stats: ReadoutStat[],
  actions: ReadoutAction[],
  formulas: string[],
  hasContent = false,
): Readout {
  return {
    status: "idle",
    hero,
    caption,
    verdict,
    usedPercent: null,
    stats,
    actions,
    formulas,
    hasContent,
  };
}

function openingAction(
  title: string,
  freeSqIn: number,
  factor: number,
  note: string,
): ReadoutAction {
  const freeCeil = ceilInt(freeSqIn);
  const grossCeil = ceilInt(freeSqIn / factor);
  const roundDia = nextTradeDiameter(roundDiameterFromSqIn(freeSqIn));
  const sqSide = Math.max(3, ceilInt(Math.sqrt(Math.max(grossCeil, 0))));
  const louverNote =
    factor === 1
      ? "No louver adjustment."
      : `With louver, gross face needs ${fmt(grossCeil)} in² (about ${articleFor(sqSide)} ${fmt(sqSide)}″ × ${fmt(sqSide)}″ grille).`;
  return {
    title,
    figure: `${fmt(freeCeil)} in² free`,
    detail: `${note} Round duct with that free area: ${articleFor(roundDia)} ${fmt(roundDia)}″ duct. ${louverNote} Minimum 3″ in any direction; screens at least 1/4″ mesh (IFGC 304.10).`,
  };
}

function makeupDuctAction(title: string, cfm: number, velocity: number): ReadoutAction {
  const areaSqFt = cfm > 0 && velocity > 0 ? cfm / velocity : 0;
  const rawDia = 12 * Math.sqrt((4 * areaSqFt) / Math.PI);
  const tradeDia = nextTradeDiameter(rawDia);
  const actualFpm = roundVelocityFpm(cfm, tradeDia);
  return {
    title,
    figure: `${fmt(tradeDia)}″ round`,
    detail: `At ${fmt(velocity)} fpm you need ${fmt1(rawDia)}″. ${articleFor(tradeDia) === "an" ? "An" : "A"} ${fmt(tradeDia)}″ duct moves ${fmt(cfm)} CFM at about ${fmt(Math.round(actualFpm))} fpm. Passive grille free area at that speed: ${fmt(ceilInt(areaSqFt * 144))} in². Interlock a motorized damper with the exhaust fan.`,
  };
}

export function equivalentRects(sqIn: number): string[] {
  if (!(sqIn > 0)) return [];
  return RECT_SIZES.filter(([w, h]) => w * h + 1e-6 >= sqIn)
    .sort((a, b) => a[0] * a[1] - b[0] * b[1])
    .slice(0, 3)
    .map(([w, h]) => `${w}×${h}`);
}

/* ── 1. GAS (COMBUSTION AIR) ────────────────────────────────────────────── */

export function calcGas(state: GasState): Readout {
  const spaces =
    state.spaces.length > 0
      ? state.spaces
      : [{ id: "room-1", name: "Room", length: 0, width: 0, height: 0 }];
  const volumes = spaces.map(roomVolume);
  const totalVol = volumes.reduce((sum, v) => sum + v, 0);
  const primaryVol = volumes[0] ?? 0;

  let fanBtu = 0;
  let otherBtu = 0;
  let sealedBtu = 0;
  const sealedNames: string[] = [];

  for (const app of state.appliances) {
    if (!(app.btu > 0)) continue;
    const bucket = ventBucket(app.vent);
    if (bucket === "skip") {
      sealedBtu += app.btu;
      sealedNames.push(app.name);
    } else if (bucket === "fan") {
      fanBtu += app.btu;
    } else {
      otherBtu += app.btu;
    }
  }

  const countedBtu = fanBtu + otherBtu;
  const hasContent = totalVol > 0 || countedBtu > 0 || sealedBtu > 0;
  const stdReq = (50 * countedBtu) / 1000;
  const ach = state.ach > 0 ? state.ach : 0;
  const achCapped = Math.min(ach, 0.6);
  const fanKair = achCapped > 0 ? (15 / achCapped) * (fanBtu / 1000) : 0;
  const otherKair = achCapped > 0 ? (21 / achCapped) * (otherBtu / 1000) : 0;
  const kairReq = fanKair + otherKair;

  const achMissing = state.achKnown && !(ach > 0);
  const useKair = state.achKnown && ach > 0 && ach < 0.4;
  const requiredVol = useKair ? kairReq : stdReq;
  const isConfined = countedBtu > 0 && totalVol + 1e-6 < stdReq;

  const lv = louverFactor(state.louver, state.louverPercent);
  const ventConn = state.ventConnectors > 0 ? state.ventConnectors : 0;
  const formulas: string[] = [];

  volumes.forEach((vol, idx) => {
    const rm = spaces[idx]!;
    if (vol > 0 || idx === 0) {
      formulas.push(
        `${rm.name || "Room"} = ${fmt1(rm.length)} × ${fmt1(rm.width)} × ${fmt1(rm.height)} = ${fmt(vol)} ft³`,
      );
    }
  });
  if (spaces.length > 1) {
    formulas.push(`Total volume = ${fmt(totalVol)} ft³`);
  }

  if (countedBtu <= 0) {
    formulas.push(
      sealedBtu > 0
        ? `Sealed combustion only (${fmt(sealedBtu)} Btu/h). Direct-vent appliances bring their own outdoor air and are not counted (IFGC 304.1 / IRC G2407.1).`
        : "No appliance drawing room air has been added yet.",
    );
    return {
      status: sealedBtu > 0 ? "ok" : "idle",
      hero: sealedBtu > 0 ? "Sealed" : "—",
      caption:
        sealedBtu > 0
          ? "direct vent brings its own air"
          : "add equipment that burns in this room",
      verdict:
        sealedBtu > 0
          ? "Nothing here pulls combustion air from the room. Direct-vent / sealed-combustion equipment uses its own outdoor intake. Do not size a room opening for it unless the appliance listing requires one."
          : "Add the furnace, water heater, dryer, or other burner. Sealed direct-vent units can stay on the list — they won't count against the room.",
      usedPercent: null,
      stats: [
        { label: "On hand", value: `${fmt(totalVol)} ft³` },
        { label: "Counted", value: "0 Btu/h" },
        { label: "Sealed", value: sealedBtu > 0 ? `${fmt(sealedBtu)} Btu/h` : "—" },
      ],
      actions: [],
      formulas,
      hasContent,
    };
  }

  formulas.push(
    `Counted input = ${fmt(countedBtu)} Btu/h` +
      (fanBtu > 0 && otherBtu > 0
        ? ` (${fmt(fanBtu)} fan-assisted + ${fmt(otherBtu)} atmospheric/unvented).`
        : fanBtu > 0
          ? " (fan-assisted or power vent, draws room air)."
          : " (atmospheric / draft hood or unvented)."),
  );

  if (sealedBtu > 0) {
    formulas.push(
      `Excluded ${fmt(sealedBtu)} Btu/h of direct-vent / sealed equipment (${sealedNames.join(", ")}). It does not use room air.`,
    );
  }

  const unventedNames = state.appliances
    .filter((a) => a.vent === "unvented" && a.btu > 0)
    .map((a) => a.name);
  if (unventedNames.length > 0) {
    formulas.push(
      `Vent-free (${unventedNames.join(", ")}): combustion products stay in the room. Count every Btu; do not mark direct-vent. Bedroom/bath limits follow the listing and IFGC 621 / IRC G2445.`,
    );
  }

  if (useKair) {
    formulas.push(
      `ACH ${fmt2(ach)} is under 0.40, so the known-infiltration method (KAIR) is required (IFGC 304.5.2 / IRC G2407.5.2).`,
    );
    formulas.push(
      "KAIR caps ACH at 0.60 max; a leakier number cannot be used to shrink the required volume.",
    );
    if (fanBtu > 0) {
      formulas.push(
        `Fan-assisted volume = (15 ÷ ${fmt2(achCapped)}) × (${fmt(fanBtu)} ÷ 1,000) = ${fmt(fanKair)} ft³`,
      );
    }
    if (otherBtu > 0) {
      formulas.push(
        `Atmospheric/unvented volume = (21 ÷ ${fmt2(achCapped)}) × (${fmt(otherBtu)} ÷ 1,000) = ${fmt(otherKair)} ft³`,
      );
    }
    formulas.push(`Required volume = ${fmt(requiredVol)} ft³`);
    formulas.push(
      `The 50 ft³ rule would be ${fmt(stdReq)} ft³ (still defines "confined space"), but KAIR governs once ACH is known and under 0.40.`,
    );
  } else {
    formulas.push(
      `Standard method: 50 ft³ × (${fmt(countedBtu)} ÷ 1,000) = ${fmt(stdReq)} ft³ (IFGC 304.5.1 / IRC G2407.5.1).`,
    );
    if (achMissing) {
      formulas.push(
        "Known ACH is selected, but ACH is blank or 0 — enter an ACH above 0 to run the known-infiltration method. Using the standard 50 ft³ method for now.",
      );
    } else if (state.achKnown && ach >= 0.4) {
      formulas.push(
        `ACH ${fmt2(ach)} is 0.40 or higher, so the standard 50 ft³ method governs.`,
      );
    } else {
      formulas.push(
        "ACH unknown — stay on the standard 50 ft³ method. Use KAIR only when blower-door infiltration is known and under 0.40 ACH.",
      );
    }
  }

  if (!(totalVol > 0)) {
    formulas.push("Enter room length, width, and height to calculate the percent loaded.");
    return {
      status: "short",
      hero: "—",
      caption: "need length, width, and height",
      verdict:
        `This equipment needs ${fmt(requiredVol)} ft³. Enter the room dimensions to see how short you are.` +
        (achMissing
          ? " (Known ACH is turned on with 0 entered — using the 50 ft³ rule until you type an ACH.)"
          : ""),
      usedPercent: null,
      stats: [
        { label: "On hand", value: "0 ft³" },
        { label: "Needed", value: `${fmt(requiredVol)} ft³` },
        { label: "Input", value: `${fmt(countedBtu)} Btu/h` },
      ],
      actions: [],
      formulas,
      hasContent,
    };
  }

  const usedPct = Math.round((requiredVol / totalVol) * 100);
  const havePct = Math.round((totalVol / requiredVol) * 100);
  const shortPct = Math.max(0, 100 - havePct);
  const shortVol = Math.max(0, requiredVol - totalVol);
  const reliesOnConnected = primaryVol + 1e-6 < requiredVol && totalVol + 1e-6 >= requiredVol;

  let status = statusFromPercent(usedPct);
  if (reliesOnConnected && status === "ok") status = "tight";

  formulas.push(
    `Capacity used = ${fmt(requiredVol)} ÷ ${fmt(totalVol)} = ${fmt(usedPct)}%. You have ${fmt(havePct)}% of required air (short ${fmt(shortVol)} ft³ / ${fmt(shortPct)}%).`,
  );
  formulas.push(
    isConfined
      ? `Confined space: room is under 50 ft³ per 1,000 Btu/h (${fmt(stdReq)} ft³).`
      : `Unconfined by the 50 ft³ rule (need ${fmt(stdReq)} ft³, have ${fmt(totalVol)} ft³).`,
  );

  const credit = Math.min(1, Math.max(0, 1 - totalVol / requiredVol));
  const twoDirect = countedBtu / 4000;
  const twoHoriz = countedBtu / 2000;
  const oneHigh = Math.max(countedBtu / 3000, ventConn);
  const indoorSame = Math.max(100, countedBtu / 1000);
  const indoorDiff = (2 * countedBtu) / 1000;
  const mechCfm = (countedBtu / 1000) * 0.35;
  const meetsVolume = totalVol + 1e-6 >= requiredVol;

  const actions: ReadoutAction[] = [];

  if (meetsVolume) {
    formulas.push(
      "Room volume meets the active method. Outdoor combustion-air openings are not required for this load.",
    );
    if (reliesOnConnected) {
      formulas.push(
        `${spaces[0]?.name || "The appliance room"} alone is ${fmt(primaryVol)} ft³ (short of ${fmt(requiredVol)} ft³). Connected rooms only count through permanent openings (IFGC 304.5.3).`,
      );
      actions.push(
        {
          title: "Connecting openings — same story",
          figure: `${fmt(ceilInt(indoorSame))} in² each`,
          detail: `Two permanent openings (within 12″ of ceiling and 12″ of floor), each at least 1 in² per 1,000 Btu/h and never under 100 in² free. A closable door does not count.`,
        },
        {
          title: "Connecting opening — different story",
          figure: `${fmt(ceilInt(indoorDiff))} in² free`,
          detail: "One or more permanent openings totaling at least 2 in² per 1,000 Btu/h free area.",
        },
      );
    }
  } else {
    const withCredit = (val: number) => val * credit;
    formulas.push(
      `Combination indoor/outdoor credit = 1 − (${fmt(totalVol)} ÷ ${fmt(requiredVol)}) = ${fmt2(credit)} (IFGC 304.7).`,
    );
    formulas.push(
      `Two openings, direct or vertical ducts: each = ${fmt(countedBtu)} ÷ 4,000 = ${fmt1(twoDirect)} in² full, ${fmt1(withCredit(twoDirect))} in² after room credit (IFGC 304.6.1).`,
    );
    formulas.push(
      `Two openings, horizontal ducts: each = ${fmt(countedBtu)} ÷ 2,000 = ${fmt1(twoHoriz)} in² full, ${fmt1(withCredit(twoHoriz))} in² after credit.`,
    );
    formulas.push(
      `One high opening = ${fmt(countedBtu)} ÷ 3,000 = ${fmt1(countedBtu / 3000)} in², and not less than vent connectors (${fmt(ventConn)} in²). After credit: ${fmt1(withCredit(oneHigh))} in² (IFGC 304.6.2). Requires ≥ 1″ side/back and ≥ 6″ front appliance clearances.`,
    );
    if (state.louver === "metal") {
      formulas.push("Metal louver = 75% free area, so gross = free ÷ 0.75 (IFGC 304.10).");
    } else if (state.louver === "wood") {
      formulas.push("Wood louver = 25% free area, so gross = free ÷ 0.25 (IFGC 304.10).");
    } else if (state.louver === "custom") {
      formulas.push(
        lv.wasLow
          ? `Custom louver free area clamped to minimum ${MIN_LOUVER_PERCENT}% (cannot divide by 0). Gross = free ÷ ${fmt2(lv.factor)}.`
          : `Custom stamped louver free area = ${fmt(lv.percent, 0)}%. Gross = free ÷ ${fmt2(lv.factor)}.`,
      );
    } else {
      formulas.push("No louver — opening cut equals free area.");
    }
    formulas.push(
      "Outdoor openings must be at least 3″ in the smallest dimension, with screens not smaller than 1/4″ mesh (IFGC 304.10).",
    );
    formulas.push(
      `Mechanical combustion air = 0.35 × (${fmt(countedBtu)} ÷ 1,000) = ${fmt1(mechCfm)} CFM from outdoors, interlocked with burners (IFGC 304.9).`,
    );
    formulas.push(
      `Indoor connecting openings instead: same story = two openings each ${fmt(ceilInt(indoorSame))} in² free (1 in²/1,000, min 100 in²); different story = ${fmt(ceilInt(indoorDiff))} in² free (2 in²/1,000) (IFGC 304.5.3).`,
    );

    actions.push(
      openingAction(
        "Two openings — direct or vertical ducts",
        withCredit(twoDirect),
        lv.factor,
        "One within 12″ of ceiling, one within 12″ of floor. Size shown is for EACH opening.",
      ),
      openingAction(
        "Two openings — horizontal ducts",
        withCredit(twoHoriz),
        lv.factor,
        "Same high/low placement; horizontal ducts double the required free area.",
      ),
      openingAction(
        "One high opening (IFGC 304.6.2)",
        withCredit(oneHigh),
        lv.factor,
        (ventConn > 0
          ? "Within 12″ of ceiling. Vent-connector area is included. "
          : "Within 12″ of ceiling; must also be ≥ total vent-connector area. ") +
          "Allowed only when appliances have at least 1″ clearance at sides/back and 6″ at front.",
      ),
      {
        title: "Or mechanical combustion air fan",
        figure: `${fmt(ceilInt(mechCfm))} CFM`,
        detail:
          "0.35 CFM per 1,000 Btu/h from outdoors (IFGC 304.9). Interlock so burners cannot fire unless the fan proves airflow.",
      },
      {
        title: "Or connect more indoor volume",
        figure: `${fmt(ceilInt(indoorSame))} in² each`,
        detail: `Same story: two permanent openings, each ${fmt(ceilInt(indoorSame))} in² free. Different story: ${fmt(ceilInt(indoorDiff))} in² free. A closable door does not count.`,
      },
    );
  }

  const confinedPrefix = isConfined ? "Confined space." : "Unconfined by the 50 ft³ rule.";
  let verdict = meetsVolume
    ? reliesOnConnected
      ? `${confinedPrefix} Together the rooms are ${fmt(usedPct)}% loaded, but ${spaces[0]?.name || "the appliance room"} alone is short. Extra rooms only count through the permanent openings below.`
      : status === "tight"
        ? `${confinedPrefix} Using ${fmt(usedPct)}% of available volume — legal, with very little margin left.`
        : `${confinedPrefix} Using ${fmt(usedPct)}% of available volume (${fmt(Math.max(0, 100 - usedPct))}% spare capacity).`
    : `${confinedPrefix} Room is ${fmt(usedPct)}% loaded — you have ${fmt(havePct)}% of needed air (${fmt(shortPct)}% short). Add outdoor combustion air or connect more indoor volume.`;

  if (useKair && !isConfined && !meetsVolume) {
    verdict = `The 50 ft³ rule calls this unconfined, but at ${fmt2(ach)} ACH the known-infiltration method requires more air. ${verdict}`;
  }
  if (achMissing) {
    verdict += " Note: Known ACH is checked with 0 entered — currently using the standard 50 ft³ method.";
  }

  return {
    status,
    hero: `${fmt(usedPct)}%`,
    caption: "of this room's air capacity used",
    verdict,
    usedPercent: usedPct,
    stats: [
      { label: "On hand", value: `${fmt(totalVol)} ft³` },
      { label: "Needed", value: `${fmt(requiredVol)} ft³` },
      { label: "Short", value: shortVol > 0 ? `${fmt(shortVol)} ft³` : "None" },
    ],
    actions,
    formulas,
    hasContent,
  };
}

/* ── 2. MAKEUP AIR ──────────────────────────────────────────────────────── */

function calcHoodGroup(
  hoods: ExhaustRow[],
  codeBook: MakeupState["codeBook"],
  sealedOnly: boolean,
  velocity: number,
): { readout: Readout; requiredMakeup: number } {
  const totalCfm = hoods.reduce((s, r) => s + Math.max(0, r.cfm), 0);
  const count = hoods.length;
  const noun = count === 1 ? (hoods[0]?.name || "Hood") : `${count} hoods together`;
  const verbNeeds = count === 1 ? "needs" : "need";
  const formulas: string[] = [];

  if (count > 1) {
    const parts = hoods.map((h) => `${h.name || "Hood"} ${fmt(Math.max(0, h.cfm))}`).join(" + ");
    formulas.push(`Simultaneous kitchen exhaust = ${parts} = ${fmt(totalCfm)} CFM.`);
  }

  if (codeBook === "nc-2018") {
    const threshold = sealedOnly ? 600 : 400;
    const required = Math.max(0, totalCfm - threshold);
    const pctOfLine = Math.round((totalCfm / threshold) * 100);

    formulas.push(
      sealedOnly
        ? "Code mode: 2018 NC Residential Code M1503.4 (all appliances direct-vent, power-vent, unvented, or electric) — makeup required only for exhaust above 600 CFM."
        : "Code mode: 2018 NC Residential Code M1503.4 / NCMC 505.2 — makeup required for exhaust above 400 CFM (exhaust − 400 CFM).",
    );

    if (totalCfm <= threshold) {
      const relation =
        totalCfm === threshold
          ? `at the ${fmt(threshold)} CFM threshold`
          : `under the ${fmt(threshold)} CFM threshold`;
      formulas.push(`${fmt(totalCfm)} CFM is ${relation} (${fmt(pctOfLine)}% of line) — no makeup air required by NC 2018.`);
      return {
        requiredMakeup: 0,
        readout: {
          status: statusFromPercent(pctOfLine),
          hero: `${fmt(pctOfLine)}%`,
          caption: `of the ${fmt(threshold)} CFM NC 2018 threshold`,
          verdict: `${fmt(totalCfm)} CFM is ${relation} — no makeup required under NC 2018 M1503.4.`,
          usedPercent: pctOfLine,
          stats: [
            { label: "Exhaust", value: `${fmt(totalCfm)} CFM` },
            { label: "Makeup req", value: "0 CFM" },
            { label: "Code", value: "NC 2018" },
          ],
          actions: [],
          formulas,
          hasContent: true,
        },
      };
    }

    formulas.push(`Required makeup = ${fmt(totalCfm)} − ${fmt(threshold)} = ${fmt(required)} CFM (NC 2018 M1503.4).`);
    formulas.push(
      "Makeup must activate automatically with the exhaust system (motorized damper interlocked with the hood).",
    );

    return {
      requiredMakeup: required,
      readout: {
        status: "short",
        hero: `${fmt(pctOfLine)}%`,
        caption: `of the ${fmt(threshold)} CFM NC 2018 threshold`,
        verdict: `${noun} ${verbNeeds} ${fmt(required)} CFM of makeup air under NC 2018 M1503.4 (exhaust above ${fmt(threshold)} CFM). Interlock a motorized damper with the hood.`,
        usedPercent: pctOfLine,
        stats: [
          { label: "Exhaust", value: `${fmt(totalCfm)} CFM` },
          { label: "Makeup req", value: `${fmt(required)} CFM` },
          { label: "Code", value: "NC 2018" },
        ],
        actions: [
          {
            title: "NC 2018 makeup required",
            figure: `${fmt(required)} CFM`,
            detail: `Exhaust above ${fmt(threshold)} CFM (${fmt(totalCfm)} − ${fmt(threshold)}). Automatic damper tied to the hood, into the same room or a permanently connected room.`,
          },
          makeupDuctAction("Makeup duct size", required, velocity),
        ],
        formulas,
        hasContent: true,
      },
    };
  }

  // Model IRC / IMC 2024 mode (future — NC 2024 not before May 1, 2027)
  const threshold = 400;
  const pctOfLine = Math.round((totalCfm / threshold) * 100);
  formulas.push(
    "Code mode: Model IRC 2024 M1503.6 / IMC 505.4 (future reference — NC 2024 takes effect no earlier than May 1, 2027).",
  );

  if (sealedOnly) {
    formulas.push(
      "All appliances are direct-vent, power-vent, unvented, or electric: Model IRC M1503.6 natural-draft makeup exception applies (0 CFM required by code, though tight homes or hood listings may still call for makeup).",
    );
    return {
      requiredMakeup: 0,
      readout: {
        status: "ok",
        hero: "Exempt",
        caption: "model 2024 all-sealed exception",
        verdict: `All-sealed house: Model IRC 2024 M1503.6 does not mandate makeup for ${fmt(totalCfm)} CFM, though tight construction or the hood manufacturer may still require it.`,
        usedPercent: null,
        stats: [
          { label: "Exhaust", value: `${fmt(totalCfm)} CFM` },
          { label: "Makeup req", value: "0 CFM" },
          { label: "Code", value: "Model 2024" },
        ],
        actions: [],
        formulas,
        hasContent: true,
      },
    };
  }

  if (totalCfm <= threshold) {
    const relation =
      totalCfm === threshold
        ? "at the 400 CFM threshold"
        : "under the 400 CFM threshold";
    formulas.push(`${fmt(totalCfm)} CFM is ${relation} — no makeup air required.`);
    return {
      requiredMakeup: 0,
      readout: {
        status: statusFromPercent(pctOfLine),
        hero: `${fmt(pctOfLine)}%`,
        caption: "of the 400 CFM Model 2024 threshold",
        verdict: `${fmt(totalCfm)} CFM is ${relation} — no makeup required under Model IRC 2024 M1503.6.`,
        usedPercent: pctOfLine,
        stats: [
          { label: "Exhaust", value: `${fmt(totalCfm)} CFM` },
          { label: "Makeup req", value: "0 CFM" },
          { label: "Code", value: "Model 2024" },
        ],
        actions: [],
        formulas,
        hasContent: true,
      },
    };
  }

  const required = totalCfm;
  formulas.push(
    `Model IRC 2024 M1503.6 requires makeup equal to the full exhaust rate: ${fmt(required)} CFM (automatic damper interlocked with hood).`,
  );

  return {
    requiredMakeup: required,
    readout: {
      status: "short",
      hero: `${fmt(pctOfLine)}%`,
      caption: "of the 400 CFM Model 2024 threshold",
      verdict: `${noun} ${verbNeeds} ${fmt(required)} CFM of makeup air under Model IRC 2024 M1503.6 (full exhaust rate). Interlock a motorized damper with the hood.`,
      usedPercent: pctOfLine,
      stats: [
        { label: "Exhaust", value: `${fmt(totalCfm)} CFM` },
        { label: "Makeup req", value: `${fmt(required)} CFM` },
        { label: "Code", value: "Model 2024" },
      ],
      actions: [
        {
          title: "Model 2024 makeup required (full exhaust)",
          figure: `${fmt(required)} CFM`,
          detail: "Full exhaust rate under IRC M1503.6. Automatic damper interlocked with the hood.",
        },
        makeupDuctAction("Makeup duct size", required, velocity),
      ],
      formulas,
      hasContent: true,
    },
  };
}

function calcDryerGroup(
  dryers: ExhaustRow[],
  codeBook: MakeupState["codeBook"],
  velocity: number,
): { readout: Readout; requiredMakeup: number; closetShort: boolean } {
  const closetDryers = dryers.filter((d) => d.kind === "dryer-closet");
  const hasCloset = closetDryers.length > 0;
  const totalCfm = dryers.reduce((s, d) => s + Math.max(0, d.cfm), 0);

  const formulas: string[] = [];
  const actions: ReadoutAction[] = [];
  const checks: { used: number; caption: string; verdict: string }[] = [];
  let closetShort = false;

  if (hasCloset) {
    formulas.push(
      "Closet dryer: permanent opening of at least 100 in² free area required through the door or approved path (NCRC M1502.1.1 / NC Fuel Gas 614.6).",
    );
    if (closetDryers.length > 1) {
      formulas.push(
        `${closetDryers.length} closet dryers entered: each dryer closet requires its own separate 100 in² minimum permanent free-area opening.`,
      );
    }

    closetDryers.forEach((d, idx) => {
      const label = closetDryers.length > 1 ? `${d.name || "Closet dryer"} #${idx + 1}` : (d.name || "Closet dryer");
      const w = d.doorWidth && d.doorWidth > 0 ? d.doorWidth : 0;
      const h = d.doorHeight && d.doorHeight > 0 ? d.doorHeight : 0;
      const gross = w * h;
      const lv = closetLouverFactor(d.doorLouver, d.doorLouverPercent);

      if (gross > 0) {
        const free = gross * lv.factor;
        const used = (100 / free) * 100;
        formulas.push(
          `${label} door opening = ${fmt1(w)}″ × ${fmt1(h)}″ = ${fmt1(gross)} in² gross × ${fmt(lv.percent, 0)}% (${lv.label}) = ${fmt1(free)} in² free. Capacity used = 100 ÷ ${fmt1(free)} = ${fmt(Math.round(used))}%.`,
        );
        if (free + 1e-6 < 100) {
          closetShort = true;
          checks.push({
            used,
            caption: "of the 100 in² closet opening",
            verdict: `${label} door free area is short: ${fmt1(free)} in² free vs 100 in² minimum (NC Fuel Gas 614.6).`,
          });
          actions.push({
            title: `${label} — closet opening`,
            figure: "100 in² free min",
            detail: `You have ${fmt1(free)} in² free (${fmt1(gross)} in² gross at ${fmt(lv.percent, 0)}%). For 100 in² free with a ${lv.label}, you need at least ${fmt(ceilInt(100 / lv.factor))} in² gross face.`,
          });
        } else {
          checks.push({
            used,
            caption: "of the 100 in² closet opening",
            verdict: `${label} opening clears 100 in² (${fmt1(free)} in² free).`,
          });
        }
      } else {
        actions.push({
          title: `${label} — closet opening`,
          figure: "100 in² free min",
          detail: `Permanent free area through the door or approved path (NCRC M1502.1.1 / NC Fuel Gas 614.6). With a ${lv.label}, gross face needs at least ${fmt(ceilInt(100 / lv.factor))} in². Measure the door grille to check it.`,
        });
      }
    });
  } else {
    formulas.push("Open laundry: the 100 in² closet-door opening rule does not apply.");
  }

  let requiredMakeup = 0;
  if (totalCfm > 0) {
    const pct200 = (totalCfm / 200) * 100;
    if (codeBook === "model-2024") {
      if (totalCfm > 200) {
        requiredMakeup = totalCfm;
        formulas.push(
          `Model IRC 2024 M1502.6 dryer trigger: ${fmt(totalCfm)} CFM exceeds 200 CFM (${fmt(Math.round(pct200))}%) — makeup air required.`,
        );
        checks.push({
          used: pct200,
          caption: "of the 200 CFM Model 2024 dryer rule",
          verdict: `Dryer exhaust (${fmt(totalCfm)} CFM) exceeds the 200 CFM Model IRC 2024 M1502.6 trigger — provide makeup air.`,
        });
        actions.push(makeupDuctAction("Dryer makeup duct (Model 2024)", totalCfm, velocity));
      } else {
        const rel = totalCfm === 200 ? "at the 200 CFM threshold" : "under the 200 CFM threshold";
        formulas.push(`Dryer exhaust (${fmt(totalCfm)} CFM) is ${rel} (Model IRC 2024 M1502.6) — no extra dryer makeup required.`);
        checks.push({
          used: pct200,
          caption: "of the 200 CFM Model 2024 dryer rule",
          verdict: `Dryer exhaust (${fmt(totalCfm)} CFM) is ${rel} — no extra makeup triggered.`,
        });
      }
    } else {
      // Current NC 2018: 200 CFM trigger is NOT in NC 2018; show clearly as a 2024 model-code note
      formulas.push(
        totalCfm > 200
          ? `Note (2024 model IRC M1502.6, not current NC 2018): ${fmt(totalCfm)} CFM exceeds the future 200 CFM model-code dryer makeup trigger. Under current NC 2018, only the 100 in² closet opening applies (NC Fuel Gas 614.6).`
          : `Dryer exhaust: ${fmt(totalCfm)} CFM. (The 200 CFM dryer makeup trigger is a 2024 model IRC M1502.6 rule, not current NC 2018.)`,
      );
      if (!hasCloset) {
        checks.push({
          used: Math.min(99, Math.round((totalCfm / 200) * 100)),
          caption: "NC 2018 open-laundry dryer",
          verdict:
            totalCfm > 200
              ? `Current NC 2018 has no 200 CFM dryer makeup trigger (that's a 2024 model IRC M1502.6 rule). Verify the dryer listing.`
              : `Dryer exhaust (${fmt(totalCfm)} CFM) in open laundry — no NC 2018 makeup trigger.`,
        });
      }
    }
  }

  formulas.push(
    "A gas dryer also consumes room combustion air — add it on the Gas tab (typically ~22,000 Btu/h, atmospheric).",
  );

  if (checks.length === 0) {
    return {
      requiredMakeup,
      closetShort,
      readout: idleReadout(
        hasCloset ? "100 in²" : "—",
        hasCloset ? "min closet door free area (NC 614.6)" : "enter dryer exhaust CFM",
        hasCloset
          ? "Measure the closet door louver (W × H and louver type) to verify 100 in² free area. Enter CFM if checking against the 2024 model 200 CFM rule."
          : "Enter the dryer exhaust CFM from the appliance listing.",
        [
          { label: "Closet min", value: hasCloset ? "100 in² free" : "n/a" },
          { label: "Exhaust", value: totalCfm > 0 ? `${fmt(totalCfm)} CFM` : "—" },
          { label: "200 CFM rule", value: codeBook === "model-2024" ? "Model 2024" : "Info only" },
        ],
        actions,
        formulas,
        true,
      ),
    };
  }

  const worst = checks.reduce((a, b) => (b.used > a.used ? b : a));
  const usedPct = Math.round(worst.used);
  const failed = checks.filter((c) => c.used > 100);

  return {
    requiredMakeup,
    closetShort,
    readout: {
      status: statusFromPercent(usedPct),
      hero: `${fmt(usedPct)}%`,
      caption: worst.caption,
      verdict: (failed.length > 0 ? failed : checks).map((c) => c.verdict).join(" "),
      usedPercent: usedPct,
      stats: [
        { label: "Exhaust", value: totalCfm > 0 ? `${fmt(totalCfm)} CFM` : "—" },
        { label: "Closet min", value: hasCloset ? "100 in² free" : "n/a" },
        { label: "Code", value: codeBook === "nc-2018" ? "NC 2018" : "Model 2024" },
      ],
      actions,
      formulas,
      hasContent: true,
    },
  };
}

function calcBathRow(cfm: number, mode: "intermittent" | "continuous"): Readout {
  const minCfm = mode === "continuous" ? 20 : 50;
  const formulas = [
    `Bath ${mode}: ${fmt(minCfm)} CFM minimum (NCRC M1507.4 / IRC M1505.4.4).`,
    "Local exhaust minimum only — a bath fan does not trip the range-hood makeup rule.",
  ];
  if (!(cfm > 0)) {
    return idleReadout(
      `${fmt(minCfm)} CFM`,
      "minimum bath exhaust",
      "Enter the installed fan CFM to check it against the code floor.",
      [
        { label: "Minimum", value: `${fmt(minCfm)} CFM` },
        { label: "Fan", value: "—" },
        { label: "Mode", value: mode === "continuous" ? "Continuous" : "Intermittent" },
      ],
      [
        {
          title: "Minimum bath exhaust",
          figure: `${fmt(minCfm)} CFM`,
          detail: "Rated at the installed duct static, not just free-air bench rating.",
        },
      ],
      formulas,
      false,
    );
  }
  const used = Math.round((minCfm / cfm) * 100);
  const status = statusFromPercent(used);
  return {
    status,
    hero: `${fmt(used)}%`,
    caption: "of bath fan used by code minimum",
    verdict:
      status === "short"
        ? `Short: ${fmt(cfm)} CFM bath fan is below the ${fmt(minCfm)} CFM minimum.`
        : `Good: ${fmt(minCfm)} CFM minimum uses ${fmt(used)}% of ${articleFor(cfm)} ${fmt(cfm)} CFM bath fan.`,
    usedPercent: used,
    stats: [
      { label: "Minimum", value: `${fmt(minCfm)} CFM` },
      { label: "Fan", value: `${fmt(cfm)} CFM` },
      { label: "Spare", value: cfm >= minCfm ? `${fmt(cfm - minCfm)} CFM` : "None" },
    ],
    actions:
      status === "short"
        ? [
            {
              title: "Step bath fan up",
              figure: `${fmt(minCfm)} CFM`,
              detail: "Minimum required bath exhaust (NCRC M1507.4 / IRC M1505.4.4).",
            },
          ]
        : [],
    formulas: [`Capacity used = ${fmt(minCfm)} ÷ ${fmt(cfm)} = ${fmt(used)}%.`, ...formulas],
    hasContent: true,
  };
}

export function calcMakeup(state: MakeupState): Readout {
  const velocity = state.ductVelocity > 0 ? state.ductVelocity : 500;
  const activeRows = state.rows.filter(
    (r) => r.cfm > 0 || r.kind === "dryer-closet",
  );

  if (activeRows.length === 0) {
    return idleReadout(
      "—",
      "add every fan that can run together",
      "Add a range hood, second hood, closet dryer, or custom exhaust and enter its rated CFM on high.",
      [
        { label: "Exhaust", value: "—" },
        { label: "Makeup req", value: "—" },
        { label: "Code", value: state.codeBook === "nc-2018" ? "NC 2018" : "Model 2024" },
      ],
      [],
      [
        state.codeBook === "nc-2018"
          ? "Default code: 2018 NC Residential Code M1503.4 (makeup = exhaust above 400 CFM, or above 600 CFM if all appliances are sealed/direct-vent/power-vent/unvented/electric)."
          : "Selected code: Model IRC 2024 M1503.6 (full exhaust over 400 CFM; NC 2024 not before May 1, 2027).",
        "Add one row per exhaust fan that can run simultaneously — CFMs add together.",
      ],
      false,
    );
  }

  const hoods = activeRows.filter((r) => r.kind === "hood" || r.kind === "downdraft");
  const dryers = activeRows.filter((r) => r.kind === "dryer-closet" || r.kind === "dryer-open");
  const baths = activeRows.filter((r) => r.kind === "bath" && r.cfm > 0);
  const commercials = activeRows.filter((r) => r.kind === "commercial" && r.cfm > 0);
  const others = activeRows.filter((r) => r.kind === "other" && r.cfm > 0);

  const subReadouts: Readout[] = [];
  let totalRequiredMakeup = 0;
  let closetShort = false;
  let bathShort = false;

  if (hoods.length > 0) {
    const res = calcHoodGroup(hoods, state.codeBook, state.sealedOnly, velocity);
    subReadouts.push(res.readout);
    totalRequiredMakeup += res.requiredMakeup;
  }

  if (dryers.length > 0) {
    const res = calcDryerGroup(dryers, state.codeBook, velocity);
    subReadouts.push(res.readout);
    totalRequiredMakeup += res.requiredMakeup;
    closetShort = res.closetShort;
  }

  for (const b of baths) {
    const r = calcBathRow(b.cfm, b.bathMode ?? "intermittent");
    subReadouts.push(r);
    if (r.status === "short") bathShort = true;
  }

  if (commercials.length > 0) {
    const commCfm = commercials.reduce((s, r) => s + Math.max(0, r.cfm), 0);
    totalRequiredMakeup += commCfm;
    subReadouts.push({
      status: "short",
      hero: `${fmt(commCfm)} CFM`,
      caption: "commercial hood makeup required",
      verdict: `Commercial kitchen exhaust (${fmt(commCfm)} CFM) requires matched makeup air (IMC 508 / NCMC 508).`,
      usedPercent: null,
      stats: [
        { label: "Commercial", value: `${fmt(commCfm)} CFM` },
        { label: "Makeup req", value: `${fmt(commCfm)} CFM` },
        { label: "Code", value: "NCMC 508" },
      ],
      actions: [makeupDuctAction("Commercial makeup duct", commCfm, velocity)],
      formulas: [
        `Commercial kitchen hood exhaust = ${fmt(commCfm)} CFM — match with conditioned/tempered makeup air per NCMC 508 / IMC 508.`,
      ],
      hasContent: true,
    });
  }

  if (others.length > 0) {
    const otherCfm = others.reduce((s, r) => s + Math.max(0, r.cfm), 0);
    totalRequiredMakeup += otherCfm;
    subReadouts.push({
      status: "short",
      hero: `${fmt(otherCfm)} CFM`,
      caption: "custom exhaust makeup to match",
      verdict: `Other exhaust (${fmt(otherCfm)} CFM): provide matched makeup air so the building does not depressurize.`,
      usedPercent: null,
      stats: [
        { label: "Exhaust", value: `${fmt(otherCfm)} CFM` },
        { label: "Makeup req", value: `${fmt(otherCfm)} CFM` },
        { label: "Path", value: "Practice" },
      ],
      actions: [makeupDuctAction("Makeup duct for other exhaust", otherCfm, velocity)],
      formulas: [`Custom/utility exhaust = ${fmt(otherCfm)} CFM — match with makeup air.`],
      hasContent: true,
    });
  }

  const rank: Record<ReadoutStatus, number> = { short: 3, tight: 2, ok: 1, idle: 0 };
  const worst = subReadouts.reduce((a, b) => {
    const ra = rank[a.status];
    const rb = rank[b.status];
    return rb > ra || (rb === ra && (b.usedPercent ?? 0) > (a.usedPercent ?? 0)) ? b : a;
  });

  const actions = subReadouts.flatMap((r) => r.actions);
  const formulas = subReadouts.flatMap((r) => r.formulas);
  const totalExhaust = activeRows.reduce((s, r) => s + Math.max(0, r.cfm), 0);

  // CRITICAL FIX: When user enters makeup air being provided, reflect it directly in the top banner!
  if (state.providedCfm > 0 && totalRequiredMakeup > 0) {
    const usedPct = Math.round((totalRequiredMakeup / state.providedCfm) * 100);
    const providedStatus = statusFromPercent(usedPct);
    const covered = usedPct <= 100;

    formulas.push(
      `Makeup being provided: ${fmt(totalRequiredMakeup)} CFM required ÷ ${fmt(state.providedCfm)} CFM provided = ${fmt(usedPct)}% loaded.`,
    );

    actions.unshift({
      title: "Makeup being provided",
      figure: `${fmt(usedPct)}% loaded`,
      detail: covered
        ? `${fmt(state.providedCfm)} CFM provided covers the ${fmt(totalRequiredMakeup)} CFM required.`
        : `${fmt(state.providedCfm)} CFM provided is short of the ${fmt(totalRequiredMakeup)} CFM required (short ${fmt(totalRequiredMakeup - state.providedCfm)} CFM).`,
    });

    // If CFM makeup is covered, check if a closet door opening or bath fan is still short
    const finalStatus: ReadoutStatus =
      closetShort || bathShort ? "short" : providedStatus;

    const extraShortNote =
      covered && (closetShort || bathShort)
        ? " However, another item below (closet door opening or bath minimum) is still short."
        : "";

    const bannerVerdict = covered
      ? `Covered: ${fmt(state.providedCfm)} CFM of makeup provided covers the ${fmt(totalRequiredMakeup)} CFM required (${fmt(usedPct)}% loaded).${extraShortNote}`
      : `Short: ${fmt(state.providedCfm)} CFM of makeup provided does not cover the ${fmt(totalRequiredMakeup)} CFM required — short ${fmt(totalRequiredMakeup - state.providedCfm)} CFM.`;

    return {
      status: finalStatus,
      hero: `${fmt(usedPct)}%`,
      caption: covered ? "of provided makeup air used" : "of provided makeup air needed (short)",
      verdict: bannerVerdict,
      usedPercent: usedPct,
      stats: [
        { label: "Exhaust", value: `${fmt(totalExhaust)} CFM` },
        { label: "Makeup req", value: `${fmt(totalRequiredMakeup)} CFM` },
        { label: "Provided", value: `${fmt(state.providedCfm)} CFM` },
      ],
      actions,
      formulas,
      hasContent: true,
    };
  }

  return {
    status: worst.status,
    hero: worst.hero,
    caption: worst.caption,
    verdict: subReadouts.map((r) => r.verdict).filter(Boolean).join(" "),
    usedPercent: worst.usedPercent,
    stats: [
      { label: "Exhaust", value: totalExhaust > 0 ? `${fmt(totalExhaust)} CFM` : "—" },
      { label: "Makeup req", value: `${fmt(totalRequiredMakeup)} CFM` },
      { label: "Code", value: state.codeBook === "nc-2018" ? "NC 2018" : "Model 2024" },
    ],
    actions,
    formulas,
    hasContent: true,
  };
}

/* ── 3. DUCTS & VENTILATION ─────────────────────────────────────────────── */

const WHOLE_HOUSE_TABLE = [
  [30, 45, 60, 75, 90],
  [45, 60, 75, 90, 105],
  [60, 75, 90, 105, 120],
  [75, 90, 105, 120, 135],
  [90, 105, 120, 135, 150],
  [105, 120, 135, 150, 165],
] as const;

export function wholeHouseTableCfm(area: number, bedrooms: number): number {
  const col = bedrooms <= 1 ? 0 : bedrooms <= 3 ? 1 : bedrooms <= 5 ? 2 : bedrooms <= 7 ? 3 : 4;
  const row =
    area <= 1500
      ? 0
      : area <= 3000
        ? 1
        : area <= 4500
          ? 2
          : area <= 6000
            ? 3
            : area <= 7500
              ? 4
              : 5;
  return WHOLE_HOUSE_TABLE[row]![col]!;
}

export function wholeHouseEquationCfm(area: number, bedrooms: number): number {
  return 0.01 * (area > 0 ? area : 0) + 7.5 * ((bedrooms > 0 ? bedrooms : 0) + 1);
}

export function calcDuctSizing(state: DuctState): Readout {
  const job = DUCT_JOBS.find((j) => j.id === state.jobId) ?? DUCT_JOBS[0]!;
  const cfm = state.cfm > 0 ? state.cfm : 0;
  const formulas = [
    `${job.label}: design around ${fmt(job.design)} fpm, max ${fmt(job.max)} fpm.`,
    "Field velocity check, not a full ACCA Manual D. Long runs, wet coils, and filters still have to fit available static pressure.",
  ];
  if (job.id === "flex-branch") {
    formulas.push(
      "Flex duct: take the rigid size, step up one trade size, and pull it tight. Sag and compression cut airflow.",
    );
  }

  if (!(cfm > 0)) {
    return idleReadout(
      "—",
      "enter the CFM",
      `Size ${job.label.toLowerCase()} from the CFM you need to move.`,
      [
        { label: "Design", value: `${fmt(job.design)} fpm` },
        { label: "Max", value: `${fmt(job.max)} fpm` },
        { label: "CFM", value: "—" },
      ],
      [],
      formulas,
      false,
    );
  }

  const areaSqFt = cfm / job.design;
  const rawDia = roundDiameterFromSqIn(areaSqFt * 144);
  const rigidDia = nextTradeDiameter(rawDia);
  const orderDia = job.id === "flex-branch" ? nextTradeDiameter(rigidDia + 0.1) : rigidDia;
  const orderFpm = roundVelocityFpm(cfm, orderDia);
  const orderPct = Math.round((orderFpm / job.max) * 100);
  const rects = equivalentRects(areaSqFt * 144);

  formulas.push(
    `Area at design speed = ${fmt(cfm)} ÷ ${fmt(job.design)} = ${fmt2(areaSqFt)} ft² (${fmt(ceilInt(areaSqFt * 144))} in²).`,
  );
  formulas.push(
    `Diameter = √(4 × area ÷ π) = ${fmt1(rawDia)}″. Next trade size: ${fmt(rigidDia)}″.`,
  );
  formulas.push(
    `In ${articleFor(orderDia)} ${fmt(orderDia)}″ duct this runs ${fmt(Math.round(orderFpm))} fpm (${fmt(orderPct)}% of ${fmt(job.max)} fpm max).`,
  );

  const oneDown = [...TRADE_DIAMETERS].filter((d) => d < orderDia).at(-1);
  if (oneDown) {
    const downFpm = roundVelocityFpm(cfm, oneDown);
    formulas.push(
      `One size down (${fmt(oneDown)}″) would run ${fmt(Math.round(downFpm))} fpm (${fmt(Math.round((downFpm / job.max) * 100))}% of max).`,
    );
  }
  if (rects.length > 0) {
    formulas.push(
      `Same free area, rectangular: ${rects.join(", ")} (friction differs slightly from round).`,
    );
  }

  let status = statusFromPercent(orderPct);
  let hero = `${fmt(orderDia)}″`;
  let caption =
    job.id === "flex-branch"
      ? "flex, one size over rigid math"
      : "round duct to order";
  let usedPercent = orderPct;
  let verdict = `${fmt(cfm)} CFM on a ${job.label.toLowerCase()} wants ${articleFor(orderDia)} ${fmt(orderDia)}″ round duct (${fmt(orderPct)}% of the ${fmt(job.max)} fpm max).`;

  const actions: ReadoutAction[] = [
    {
      title: "Recommended duct size",
      figure: `${fmt(orderDia)}″ round`,
      detail:
        rects.length > 0
          ? `About ${fmt(Math.round(orderFpm))} fpm. Rectangular options with similar area: ${rects.join(", ")}.`
          : `About ${fmt(Math.round(orderFpm))} fpm.`,
    },
  ];

  // Existing duct checker: supports BOTH round AND rectangular!
  if (state.existingShape === "round" && state.existingDia > 0) {
    const vel = roundVelocityFpm(cfm, state.existingDia);
    const pct = Math.round((vel / job.max) * 100);
    status = statusFromPercent(pct);
    hero = `${fmt(pct)}%`;
    caption = "of max velocity in your existing round duct";
    usedPercent = pct;
    formulas.push(
      `Existing ${fmt1(state.existingDia)}″ round duct: velocity = ${fmt(Math.round(vel))} fpm (${fmt(pct)}% of ${fmt(job.max)} fpm max).`,
    );
    verdict =
      pct > 100
        ? `Short on duct: existing ${fmt1(state.existingDia)}″ round runs ${fmt(Math.round(vel))} fpm (${fmt(pct - 100)}% over the ${fmt(job.max)} fpm max). Step up to ${articleFor(orderDia)} ${fmt(orderDia)}″.`
        : `Existing ${fmt1(state.existingDia)}″ round carries ${fmt(cfm)} CFM at ${fmt(Math.round(vel))} fpm (${fmt(pct)}% of max).`;
  } else if (
    state.existingShape === "rect" &&
    state.existingWidth > 0 &&
    state.existingHeight > 0
  ) {
    const vel = rectVelocityFpm(cfm, state.existingWidth, state.existingHeight);
    const eqRound = rectEquivalentRound(state.existingWidth, state.existingHeight);
    const pct = Math.round((vel / job.max) * 100);
    const areaIn = state.existingWidth * state.existingHeight;
    status = statusFromPercent(pct);
    hero = `${fmt(pct)}%`;
    caption = "of max velocity in your existing rectangular duct";
    usedPercent = pct;
    formulas.push(
      `Existing ${fmt1(state.existingWidth)}″ × ${fmt1(state.existingHeight)}″ rectangular duct (${fmt1(areaIn)} in², equiv. ${fmt1(eqRound)}″ round): velocity = ${fmt(Math.round(vel))} fpm (${fmt(pct)}% of ${fmt(job.max)} fpm max).`,
    );
    verdict =
      pct > 100
        ? `Short on duct: existing ${fmt1(state.existingWidth)}×${fmt1(state.existingHeight)}″ rectangular duct runs ${fmt(Math.round(vel))} fpm (${fmt(pct - 100)}% over the ${fmt(job.max)} fpm max). Equivalent to ${fmt1(eqRound)}″ round; step up to ${articleFor(orderDia)} ${fmt(orderDia)}″ round${rects.length > 0 ? ` or ${rects[0]}″ rect` : ""}.`
        : `Existing ${fmt1(state.existingWidth)}×${fmt1(state.existingHeight)}″ rectangular duct carries ${fmt(cfm)} CFM at ${fmt(Math.round(vel))} fpm (${fmt(pct)}% of max; equiv. ${fmt1(eqRound)}″ round).`;
  }

  return {
    status,
    hero,
    caption,
    verdict,
    usedPercent,
    stats: [
      { label: "CFM", value: fmt(cfm) },
      { label: "Design", value: `${fmt(job.design)} fpm` },
      { label: "Max", value: `${fmt(job.max)} fpm` },
    ],
    actions,
    formulas,
    hasContent: true,
  };
}

export function calcGrille(state: DuctState): Readout {
  const cfm = state.grilleCfm > 0 ? state.grilleCfm : 0;
  const w = state.grilleWidth > 0 ? state.grilleWidth : 0;
  const h = state.grilleHeight > 0 ? state.grilleHeight : 0;
  const { clamped: freePct, wasLow } = clampLouverPercent(
    state.grilleFreePercent > 0 ? state.grilleFreePercent : 75,
  );
  const faceFpm = state.grilleFaceFpm > 0 ? state.grilleFaceFpm : 400;
  const gross = w * h;
  const free = (freePct / 100) * gross;
  const capCfm = (free / 144) * faceFpm;

  const formulas = [
    "Grille capacity = (width × height × free %) ÷ 144 × face velocity.",
    "Return grilles are typically held near 300–500 fpm to stay quiet; transfer grilles even slower.",
    `Free area = ${fmt1(w)} × ${fmt1(h)} × ${fmt(freePct, 0)}% = ${fmt1(free)} in².` +
      (wasLow ? ` (Free area clamped to minimum ${MIN_LOUVER_PERCENT}%.)` : ""),
  ];

  if (!(gross > 0) || !(cfm > 0)) {
    return idleReadout(
      "—",
      "need CFM and grille size",
      "Measure the grille face, enter stamped free-area % (75% for unknown metal), and set target face velocity.",
      [
        { label: "Free area", value: gross > 0 ? `${fmt(Math.round(free))} in²` : "—" },
        { label: "Face", value: `${fmt(faceFpm)} fpm` },
        { label: "Can move", value: capCfm > 0 ? `${fmt(Math.round(capCfm))} CFM` : "—" },
      ],
      [],
      formulas,
      gross > 0 || cfm > 0,
    );
  }

  const usedPct = Math.round((cfm / capCfm) * 100);
  const neededFree = (cfm / faceFpm) * 144;
  const status = statusFromPercent(usedPct);
  formulas.push(`This grille moves ${fmt1(capCfm)} CFM at ${fmt(faceFpm)} fpm.`);
  formulas.push(`Capacity used = ${fmt(cfm)} ÷ ${fmt1(capCfm)} = ${fmt(usedPct)}%.`);

  return {
    status,
    hero: `${fmt(usedPct)}%`,
    caption: "of this grille's capacity used",
    verdict:
      status === "short"
        ? `Short: ${fmt1(w)}×${fmt1(h)}″ at ${fmt(freePct, 0)}% free moves about ${fmt(Math.round(capCfm))} CFM; you need ${fmt(cfm)} CFM.`
        : `Good: ${fmt(cfm)} CFM uses ${fmt(usedPct)}% of what this grille passes at ${fmt(faceFpm)} fpm.`,
    usedPercent: usedPct,
    stats: [
      { label: "Can move", value: `${fmt(Math.round(capCfm))} CFM` },
      { label: "Need", value: `${fmt(cfm)} CFM` },
      { label: "Free area", value: `${fmt(Math.round(free))} in²` },
    ],
    actions:
      status === "short"
        ? [
            {
              title: "Free area needed",
              figure: `${fmt(ceilInt(neededFree))} in² free`,
              detail: `At ${fmt(faceFpm)} fpm. At ${fmt(freePct, 0)}% free area, gross grille face needs about ${fmt(ceilInt(neededFree / (freePct / 100)))} in².`,
            },
          ]
        : [],
    formulas,
    hasContent: true,
  };
}

export function calcWholeHouse(state: DuctState): Readout {
  const area = state.houseArea > 0 ? state.houseArea : 0;
  const bedrooms = state.houseBedrooms >= 0 && Number.isFinite(state.houseBedrooms) ? state.houseBedrooms : 0;
  const run = RUN_TIME_OPTIONS.find((r) => r.id === state.houseRunId) ?? RUN_TIME_OPTIONS[0]!;

  let eq = wholeHouseEquationCfm(area, bedrooms);
  let tbl = area > 0 ? wholeHouseTableCfm(area, bedrooms) : 0;

  const formulas = [
    `Equation: (0.01 × ${fmt(area)}) + (7.5 × (${fmt(bedrooms)} + 1)) = ${fmt1(eq)} CFM (NCRC M1507.3.3 / IRC M1505.4.3).`,
    `Table value for ${fmt(area)} ft² and ${fmt(bedrooms)} bedrooms: ${fmt(tbl)} CFM. Meeting either the equation or the table satisfies code.`,
  ];

  if (state.houseBalanced) {
    formulas.push(
      "Balanced-system credit (30%): balanced supply & exhaust ducted to bedrooms + living space → × 0.70.",
    );
    eq *= 0.7;
    tbl *= 0.7;
  }

  if (run.factor !== 1) {
    formulas.push(
      `${run.label}: multiply continuous rate by ${fmt1(run.factor)} (Table M1505.4.3(2) / NCRC M1507.3.3(2)).`,
    );
    eq *= run.factor;
    tbl *= run.factor;
  }

  formulas.push(`Target outdoor air while fan runs (equation): ${fmt1(eq)} CFM.`);

  if (!(area > 0)) {
    return idleReadout(
      "—",
      "enter floor area",
      "Whole-house outdoor air for occupants (not combustion air). Enter conditioned floor area and bedrooms.",
      [
        { label: "Equation", value: "—" },
        { label: "Table", value: "—" },
        { label: "Bedrooms", value: fmt(bedrooms) },
      ],
      [],
      formulas,
      false,
    );
  }

  const actions: ReadoutAction[] = [
    {
      title: "Whole-house outdoor air target",
      figure: `${fmt(ceilInt(eq))} CFM`,
      detail: `Equation path: ${fmt(ceilInt(eq))} CFM. Table path: ${fmt(ceilInt(tbl))} CFM. Meeting either satisfies NCRC M1507.3.3 / IRC M1505.4.3.`,
    },
  ];

  if (state.houseFanCfm > 0) {
    const usedPct = Math.round((eq / state.houseFanCfm) * 100);
    const status = statusFromPercent(usedPct);
    formulas.push(
      `Installed fan: ${fmt(ceilInt(eq))} ÷ ${fmt(state.houseFanCfm)} = ${fmt(usedPct)}% of fan capacity used.`,
    );
    return {
      status,
      hero: `${fmt(usedPct)}%`,
      caption: "of ventilation fan capacity used",
      verdict:
        status === "short"
          ? `Short: ${fmt(state.houseFanCfm)} CFM fan does not cover ${fmt(ceilInt(eq))} CFM (equation).${tbl > 0 ? ` Table path is ${fmt(ceilInt(tbl))} CFM.` : ""}`
          : `${fmt(state.houseFanCfm)} CFM covers the equation (${fmt(ceilInt(eq))} CFM) at ${fmt(usedPct)}% loaded. Table path is ${fmt(ceilInt(tbl))} CFM.`,
      usedPercent: usedPct,
      stats: [
        { label: "Equation", value: `${fmt(ceilInt(eq))} CFM` },
        { label: "Table", value: `${fmt(ceilInt(tbl))} CFM` },
        { label: "Fan", value: `${fmt(state.houseFanCfm)} CFM` },
      ],
      actions,
      formulas,
      hasContent: true,
    };
  }

  return {
    status: "ok",
    hero: `${fmt(ceilInt(eq))} CFM`,
    caption: "outdoor air while fan runs",
    verdict: `Equation says ${fmt(ceilInt(eq))} CFM; table says ${fmt(ceilInt(tbl))} CFM. Either meets NCRC M1507.3.3 / IRC M1505.4.3. Enter a fan CFM to see percent loaded.`,
    usedPercent: null,
    stats: [
      { label: "Equation", value: `${fmt(ceilInt(eq))} CFM` },
      { label: "Table", value: `${fmt(ceilInt(tbl))} CFM` },
      { label: "Bedrooms", value: fmt(bedrooms) },
    ],
    actions,
    formulas,
    hasContent: true,
  };
}

export function calcLocalExhaust(state: DuctState): Readout {
  const minCfm =
    state.localRoom === "kitchen"
      ? state.localMode === "continuous"
        ? 25
        : 100
      : state.localMode === "continuous"
        ? 20
        : 50;
  const roomLabel = state.localRoom === "kitchen" ? "Kitchen" : "Bath";
  const formulas = [
    `${roomLabel}, ${state.localMode}: ${fmt(minCfm)} CFM minimum (NCRC M1507.4 / IRC M1505.4.4).`,
    state.localRoom === "kitchen"
      ? "Minimum local exhaust only. For hoods over 400 CFM, use the Makeup tab."
      : "Bath minimum only — does not trip the range-hood makeup rule.",
  ];
  const fan = state.localFanCfm > 0 ? state.localFanCfm : 0;

  if (!(fan > 0)) {
    return idleReadout(
      `${fmt(minCfm)} CFM`,
      `${roomLabel.toLowerCase()} exhaust minimum`,
      `Code minimum is ${fmt(minCfm)} CFM. Enter the fan CFM to check percent loaded.`,
      [
        { label: "Minimum", value: `${fmt(minCfm)} CFM` },
        { label: "Fan", value: "—" },
        { label: "Mode", value: state.localMode === "continuous" ? "Continuous" : "Intermittent" },
      ],
      [
        {
          title: "Minimum exhaust to install",
          figure: `${fmt(minCfm)} CFM`,
          detail: "Rated at the installed duct static, not just bare fan output.",
        },
      ],
      formulas,
      false,
    );
  }

  const usedPct = Math.round((minCfm / fan) * 100);
  const status = statusFromPercent(usedPct);
  return {
    status,
    hero: `${fmt(usedPct)}%`,
    caption: "of fan used by code minimum",
    verdict:
      status === "short"
        ? `Short: ${roomLabel} requires ${fmt(minCfm)} CFM and this fan is ${fmt(fan)} CFM.`
        : `Good: ${fmt(minCfm)} CFM minimum uses ${fmt(usedPct)}% of ${articleFor(fan)} ${fmt(fan)} CFM fan.`,
    usedPercent: usedPct,
    stats: [
      { label: "Minimum", value: `${fmt(minCfm)} CFM` },
      { label: "Fan", value: `${fmt(fan)} CFM` },
      { label: "Spare", value: fan >= minCfm ? `${fmt(fan - minCfm)} CFM` : "None" },
    ],
    actions:
      status === "short"
        ? [
            {
              title: "Minimum to install",
              figure: `${fmt(minCfm)} CFM`,
              detail: "Local exhaust floor. If it is a kitchen hood over 400 CFM, check Makeup too.",
            },
          ]
        : [],
    formulas: [`Capacity used = ${fmt(minCfm)} ÷ ${fmt(fan)} = ${fmt(usedPct)}%.`, ...formulas],
    hasContent: true,
  };
}

export function calcDucts(state: DuctState): Readout {
  if (state.mode === "grille") return calcGrille(state);
  if (state.mode === "whole-house") return calcWholeHouse(state);
  if (state.mode === "local") return calcLocalExhaust(state);
  return calcDuctSizing(state);
}
