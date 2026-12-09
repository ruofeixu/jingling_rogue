/* generated from packages/presentation — do not edit */

// src/screen-model.ts
var SCREEN_IDS = [
  "title",
  "mode",
  "starter",
  "settings",
  "codex-list",
  "codex-entry",
  "eggs",
  "achievements",
  "stats",
  "slots",
  "glossary",
  "hatch",
  "battle",
  "arts",
  "switch",
  "party",
  "bag",
  "catch",
  "shop",
  "summary",
  "omen",
  "map",
  "target",
  "defeat",
  "victory"
];
var SCREEN_ID_SET = new Set(Array.from(SCREEN_IDS));
var REASON_STATES = /* @__PURE__ */ new Set(["error", "locked"]);
function isScreenId(value) {
  return SCREEN_ID_SET.has(value);
}
var RESERVED_SCREEN_IDS = /* @__PURE__ */ new Set(["diagnostics"]);
function assertKnownScreen(screenId) {
  if (!SCREEN_ID_SET.has(screenId) && !RESERVED_SCREEN_IDS.has(screenId)) {
    throw new Error(`unknown screen: ${screenId}`);
  }
}
function buildAction(input) {
  if (!input.id) {
    throw new Error("action id must be a non-empty stable id");
  }
  if (!input.label) {
    throw new Error(`action ${input.id} must have a label`);
  }
  const enabled = input.enabled ?? true;
  if (!enabled && !input.disabledReason) {
    throw new Error(`action ${input.id} is disabled and must carry a disabledReason`);
  }
  return Object.freeze({
    id: input.id,
    label: input.label,
    enabled,
    disabledReason: enabled ? null : input.disabledReason ?? null,
    selected: input.selected === true,
    ...input.mark && input.mark !== "neutral" ? { mark: input.mark } : {}
  });
}
function buildScreenModel(input) {
  assertKnownScreen(input.screenId);
  if (!input.accessibleName) {
    throw new Error(`screen ${input.screenId} must have an accessibleName`);
  }
  if (REASON_STATES.has(input.state) && !input.reason) {
    throw new Error(`screen ${input.screenId} in ${input.state} must carry a reason`);
  }
  return Object.freeze({
    screenId: input.screenId,
    state: input.state,
    accessibleName: input.accessibleName,
    primaryAction: input.primaryAction ? buildAction(input.primaryAction) : null,
    secondaryActions: Object.freeze((input.secondaryActions ?? []).map(buildAction)),
    reason: input.reason ?? null,
    lines: Object.freeze(Array.from(input.lines ?? []))
  });
}

// src/manifest.ts
var RENDERERS = /* @__PURE__ */ new Set(["legacy", "presentation"]);
var MIGRATED = /* @__PURE__ */ new Set([
  "title",
  "mode",
  "settings",
  "codex-list",
  "codex-entry",
  "eggs",
  "achievements",
  "stats",
  "slots",
  "glossary",
  "starter",
  "battle",
  "arts",
  "switch",
  "party",
  "bag",
  "target",
  "catch",
  "summary",
  "shop",
  "omen",
  "map",
  "defeat",
  "victory",
  "hatch"
]);
function baseManifest() {
  const entries = Array.from(SCREEN_IDS).map(
    (id) => [
      id,
      Object.freeze({ renderer: MIGRATED.has(id) ? "presentation" : "legacy" })
    ]
  );
  return Object.freeze(Object.fromEntries(entries));
}
var SCREEN_MANIFEST = baseManifest();
function assertKnown(screenId, manifest) {
  if (!Object.prototype.hasOwnProperty.call(manifest, screenId)) {
    throw new Error(`unknown screen: ${screenId}`);
  }
}
function selectRenderer(screenId, manifest = SCREEN_MANIFEST, options = {}) {
  assertKnown(screenId, manifest);
  if (options.globalLegacyFallback) {
    return "legacy";
  }
  return manifest[screenId].renderer;
}
function isPresentationOwned(screenId, manifest = SCREEN_MANIFEST, options = {}) {
  return selectRenderer(screenId, manifest, options) === "presentation";
}
function withRenderer(screenId, renderer, manifest = SCREEN_MANIFEST) {
  assertKnown(screenId, manifest);
  if (!RENDERERS.has(renderer)) {
    throw new Error(`unsupported renderer: ${String(renderer)}`);
  }
  return Object.freeze({
    ...manifest,
    [screenId]: Object.freeze({ renderer })
  });
}

// src/viewport.ts
var DESIGN_WIDTH = 750;
var DESIGN_HEIGHT = 1334;
function clampInset(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return value;
}
function designFor(orientation, aspect) {
  const short = DESIGN_WIDTH;
  const long = DESIGN_HEIGHT;
  if (orientation === "portrait") {
    const height = Math.round(short / aspect);
    return height >= long ? { width: short, height } : { width: Math.round(long * aspect), height: long };
  }
  const width = Math.round(short * aspect);
  return width >= long ? { width, height: short } : { width: long, height: Math.round(long / aspect) };
}
function buildViewport(input) {
  if (!(input.width > 0) || !(input.height > 0)) {
    throw new Error(`viewport must be positive, got ${input.width}x${input.height}`);
  }
  const orientation = input.width > input.height ? "landscape" : "portrait";
  const design = designFor(orientation, input.width / input.height);
  const safe = Object.freeze({
    top: clampInset(input.safeArea?.top),
    bottom: clampInset(input.safeArea?.bottom),
    left: clampInset(input.safeArea?.left),
    right: clampInset(input.safeArea?.right)
  });
  const content = Object.freeze({
    width: Math.max(0, design.width - safe.left - safe.right),
    height: Math.max(0, design.height - safe.top - safe.bottom)
  });
  return Object.freeze({
    orientation,
    design: Object.freeze(design),
    device: Object.freeze({ width: input.width, height: input.height }),
    safe,
    content
  });
}
function contentCenterOffset(viewport) {
  return {
    x: (viewport.safe.left - viewport.safe.right) / 2,
    y: (viewport.safe.bottom - viewport.safe.top) / 2
  };
}

// ../core/src/tables/arts.json
var arts_default = [
  {
    id: "cinder_claw",
    name: "\u7076\u722A",
    affinity: "flame",
    power: 40,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ash_veil",
    name: "\u7070\u5E54",
    affinity: "flame",
    power: 20,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "kiln_burst",
    name: "\u7A91\u7206",
    affinity: "flame",
    power: 35,
    focus: 10,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "well_thread",
    name: "\u4E95\u4E1D",
    affinity: "tide",
    power: 35,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "drip_fang",
    name: "\u6EF4\u7259",
    affinity: "tide",
    power: 45,
    focus: 20,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "toxic",
        chance: 1
      }
    ]
  },
  {
    id: "tide_lash",
    name: "\u6F6E\u97AD",
    affinity: "tide",
    power: 65,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "peach_strike",
    name: "\u6843\u51FB",
    affinity: "wood",
    power: 40,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ward_bark",
    name: "\u62A4\u76AE",
    affinity: "wood",
    power: 0,
    focus: 15,
    effects: [
      {
        kind: "heal",
        ratio: 0.25
      }
    ]
  },
  {
    id: "mask_slam",
    name: "\u50A9\u649E",
    affinity: "wood",
    power: 60,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "pebble_toss",
    name: "\u6295\u783E",
    affinity: "stone",
    power: 35,
    focus: 30,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ridge_guard",
    name: "\u5CAD\u536B",
    affinity: "stone",
    power: 20,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "crag_fall",
    name: "\u5D82\u843D",
    affinity: "stone",
    power: 75,
    focus: 8,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "spark_cut",
    name: "\u7535\u526A",
    affinity: "bolt",
    power: 40,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "static_web",
    name: "\u9759\u7F51",
    affinity: "bolt",
    power: 30,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "thunder_coil",
    name: "\u96F7\u7EDE",
    affinity: "bolt",
    power: 70,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "rime_needle",
    name: "\u971C\u9488",
    affinity: "frost",
    power: 40,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "chill_dust",
    name: "\u5BD2\u7C89",
    affinity: "frost",
    power: 25,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "glacier_silk",
    name: "\u51B0\u7F2B",
    affinity: "frost",
    power: 65,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ink_swipe",
    name: "\u58A8\u626B",
    affinity: "shade",
    power: 40,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "shade_nudge",
    name: "\u5F71\u63A8",
    affinity: "shade",
    power: 30,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "wail_mark",
    name: "\u591C\u8BB0",
    affinity: "shade",
    power: 65,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "lamp_dust",
    name: "\u706F\u5C51",
    affinity: "light",
    power: 35,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "halo_cut",
    name: "\u6655\u88C1",
    affinity: "light",
    power: 45,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "solar_bead",
    name: "\u65E5\u73E0",
    affinity: "light",
    power: 70,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "hearth_spit",
    name: "\u7076\u553E",
    affinity: "flame",
    power: 50,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "burn",
        chance: 1
      }
    ]
  },
  {
    id: "cistern_pull",
    name: "\u6C72\u4E95",
    affinity: "tide",
    power: 50,
    focus: 15,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "root_snare",
    name: "\u6839\u7ECA",
    affinity: "wood",
    power: 50,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "stage",
        stat: "spd",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "millstone",
    name: "\u78E8\u76D8",
    affinity: "stone",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "bell_spark",
    name: "\u94C3\u706B",
    affinity: "bolt",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "snow_bite",
    name: "\u96EA\u556E",
    affinity: "frost",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ledger_cut",
    name: "\u7C3F\u88C1",
    affinity: "shade",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "wick_flare",
    name: "\u82AF\u7130",
    affinity: "light",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "clay_shot",
    name: "\u9676\u4E38",
    affinity: "stone",
    power: 45,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "lotus_slap",
    name: "\u8377\u62CD",
    affinity: "wood",
    power: 45,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "paper_edge",
    name: "\u7EB8\u5203",
    affinity: "shade",
    power: 45,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "bronze_hum",
    name: "\u94DC\u9E23",
    affinity: "light",
    power: 45,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "ember_mend",
    name: "\u70EC\u517B",
    affinity: "flame",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "heal",
        ratio: 0.3
      }
    ]
  },
  {
    id: "spring_mend",
    name: "\u6CC9\u517B",
    affinity: "tide",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "heal",
        ratio: 0.3
      }
    ]
  },
  {
    id: "grove_mend",
    name: "\u6797\u517B",
    affinity: "wood",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "heal",
        ratio: 0.3
      }
    ]
  },
  {
    id: "dawn_mend",
    name: "\u6653\u517B",
    affinity: "light",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "heal",
        ratio: 0.3
      }
    ]
  },
  {
    id: "twin_peck",
    name: "\u8FDE\u5544",
    affinity: "wood",
    power: 15,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 3
      }
    ]
  },
  {
    id: "veil_guard",
    name: "\u5E55\u5B88",
    affinity: "stone",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "life_sip",
    name: "\u6C72\u547D",
    affinity: "shade",
    power: 60,
    focus: 10,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "decoy_paper",
    name: "\u7EB8\u4FD1",
    affinity: "shade",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "substitute"
      }
    ]
  },
  {
    id: "cinder_rain",
    name: "\u70AD\u96E8",
    affinity: "flame",
    power: 20,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "soot_brand",
    name: "\u7070\u5370",
    affinity: "flame",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "burn",
        chance: 0.3
      }
    ]
  },
  {
    id: "kiln_guard",
    name: "\u7A91\u5B88",
    affinity: "flame",
    power: 0,
    focus: 12,
    effects: [
      {
        kind: "stage",
        stat: "def",
        delta: 1,
        on: "user"
      }
    ]
  },
  {
    id: "hearth_drain",
    name: "\u7076\u6C72",
    affinity: "flame",
    power: 45,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.4
      }
    ]
  },
  {
    id: "well_coil",
    name: "\u4E95\u7EDE",
    affinity: "tide",
    power: 18,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "mire_spit",
    name: "\u6DD6\u553E",
    affinity: "tide",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "poison",
        chance: 0.3
      }
    ]
  },
  {
    id: "tide_guard",
    name: "\u6F6E\u5B88",
    affinity: "tide",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "foam_veil",
    name: "\u6CAB\u5E55",
    affinity: "tide",
    power: 0,
    focus: 12,
    effects: [
      {
        kind: "stage",
        stat: "spd",
        delta: 1,
        on: "user"
      }
    ]
  },
  {
    id: "bark_spike",
    name: "\u76AE\u523A",
    affinity: "wood",
    power: 40,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "leaf_bind",
    name: "\u53F6\u7F1A",
    affinity: "wood",
    power: 35,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "stage",
        stat: "atk",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "grove_guard",
    name: "\u6797\u5B88",
    affinity: "wood",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "sap_sip",
    name: "\u6DB2\u6C72",
    affinity: "wood",
    power: 50,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "gravel_burst",
    name: "\u783E\u7206",
    affinity: "stone",
    power: 18,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "stone_stare",
    name: "\u5CA9\u51DD",
    affinity: "stone",
    power: 0,
    focus: 15,
    effects: [
      {
        kind: "stage",
        stat: "atk",
        delta: -2,
        on: "target"
      }
    ]
  },
  {
    id: "cairn_guard",
    name: "\u51A2\u5B88",
    affinity: "stone",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "slate_sub",
    name: "\u7891\u4FD1",
    affinity: "stone",
    power: 0,
    focus: 8,
    effects: [
      {
        kind: "substitute"
      }
    ]
  },
  {
    id: "spark_fan",
    name: "\u7535\u6247",
    affinity: "bolt",
    power: 18,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "static_bite",
    name: "\u9759\u566C",
    affinity: "bolt",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "paralyze",
        chance: 0.3
      }
    ]
  },
  {
    id: "coil_guard",
    name: "\u7EDE\u5B88",
    affinity: "bolt",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "wire_sip",
    name: "\u4E1D\u6C72",
    affinity: "bolt",
    power: 50,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.4
      }
    ]
  },
  {
    id: "frost_needles",
    name: "\u971C\u7C07",
    affinity: "frost",
    power: 15,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 3
      }
    ]
  },
  {
    id: "rime_brand",
    name: "\u51B0\u5370",
    affinity: "frost",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "stage",
        stat: "spd",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "ice_guard",
    name: "\u51B0\u5B88",
    affinity: "frost",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "hail_sip",
    name: "\u96F9\u6C72",
    affinity: "frost",
    power: 50,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.4
      }
    ]
  },
  {
    id: "ink_spray",
    name: "\u58A8\u6E85",
    affinity: "shade",
    power: 18,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "night_bind",
    name: "\u591C\u7F1A",
    affinity: "shade",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "poison",
        chance: 0.3
      }
    ]
  },
  {
    id: "shade_guard",
    name: "\u5F71\u5B88",
    affinity: "shade",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "ghost_sub",
    name: "\u9B42\u4FD1",
    affinity: "shade",
    power: 0,
    focus: 8,
    effects: [
      {
        kind: "substitute"
      }
    ]
  },
  {
    id: "lamp_burst",
    name: "\u706F\u7206",
    affinity: "light",
    power: 55,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "halo_guard",
    name: "\u6655\u5B88",
    affinity: "light",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "bead_rain",
    name: "\u73E0\u96E8",
    affinity: "light",
    power: 18,
    focus: 15,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "wick_sip",
    name: "\u82AF\u6C72",
    affinity: "light",
    power: 50,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.4
      }
    ]
  },
  {
    id: "clay_bind",
    name: "\u9676\u7F1A",
    affinity: "stone",
    power: 40,
    focus: 15,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "stage",
        stat: "def",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "lotus_drain",
    name: "\u8377\u6C72",
    affinity: "wood",
    power: 45,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "paper_guard",
    name: "\u7EB8\u5B88",
    affinity: "shade",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "bronze_guard",
    name: "\u94DC\u5B88",
    affinity: "light",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "ember_stack",
    name: "\u70EC\u53E0",
    affinity: "flame",
    power: 12,
    focus: 12,
    effects: [
      {
        kind: "damage",
        hits: 4
      }
    ]
  },
  {
    id: "spring_coil",
    name: "\u6CC9\u7EDE",
    affinity: "tide",
    power: 55,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "grove_spike",
    name: "\u6797\u523A",
    affinity: "wood",
    power: 55,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "void_cannon",
    name: "\u5F52\u589F\u70AE",
    affinity: "bolt",
    power: 80,
    focus: 5,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_1",
    name: "\u95F2\u672F1",
    affinity: "tide",
    power: 31,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_2",
    name: "\u95F2\u672F2",
    affinity: "stone",
    power: 32,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_3",
    name: "\u95F2\u672F3",
    affinity: "wood",
    power: 33,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_4",
    name: "\u95F2\u672F4",
    affinity: "bolt",
    power: 34,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_5",
    name: "\u95F2\u672F5",
    affinity: "frost",
    power: 35,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_6",
    name: "\u95F2\u672F6",
    affinity: "shade",
    power: 36,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_7",
    name: "\u95F2\u672F7",
    affinity: "light",
    power: 37,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_8",
    name: "\u95F2\u672F8",
    affinity: "flame",
    power: 38,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_9",
    name: "\u95F2\u672F9",
    affinity: "tide",
    power: 39,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_10",
    name: "\u95F2\u672F10",
    affinity: "stone",
    power: 40,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_11",
    name: "\u95F2\u672F11",
    affinity: "wood",
    power: 41,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_12",
    name: "\u95F2\u672F12",
    affinity: "bolt",
    power: 42,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_13",
    name: "\u95F2\u672F13",
    affinity: "frost",
    power: 43,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_14",
    name: "\u95F2\u672F14",
    affinity: "shade",
    power: 44,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_15",
    name: "\u95F2\u672F15",
    affinity: "light",
    power: 45,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_16",
    name: "\u95F2\u672F16",
    affinity: "flame",
    power: 46,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_17",
    name: "\u95F2\u672F17",
    affinity: "tide",
    power: 47,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_18",
    name: "\u95F2\u672F18",
    affinity: "stone",
    power: 48,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_19",
    name: "\u95F2\u672F19",
    affinity: "wood",
    power: 49,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_20",
    name: "\u95F2\u672F20",
    affinity: "bolt",
    power: 50,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_21",
    name: "\u95F2\u672F21",
    affinity: "frost",
    power: 51,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_22",
    name: "\u95F2\u672F22",
    affinity: "shade",
    power: 52,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_23",
    name: "\u95F2\u672F23",
    affinity: "light",
    power: 53,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_24",
    name: "\u95F2\u672F24",
    affinity: "flame",
    power: 54,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_25",
    name: "\u95F2\u672F25",
    affinity: "tide",
    power: 55,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_26",
    name: "\u95F2\u672F26",
    affinity: "stone",
    power: 56,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_27",
    name: "\u95F2\u672F27",
    affinity: "wood",
    power: 57,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_28",
    name: "\u95F2\u672F28",
    affinity: "bolt",
    power: 58,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_29",
    name: "\u95F2\u672F29",
    affinity: "frost",
    power: 59,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_30",
    name: "\u95F2\u672F30",
    affinity: "shade",
    power: 60,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_31",
    name: "\u95F2\u672F31",
    affinity: "light",
    power: 61,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_32",
    name: "\u95F2\u672F32",
    affinity: "flame",
    power: 62,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_33",
    name: "\u95F2\u672F33",
    affinity: "tide",
    power: 63,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_34",
    name: "\u95F2\u672F34",
    affinity: "stone",
    power: 64,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_35",
    name: "\u95F2\u672F35",
    affinity: "wood",
    power: 65,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_36",
    name: "\u95F2\u672F36",
    affinity: "bolt",
    power: 66,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_37",
    name: "\u95F2\u672F37",
    affinity: "frost",
    power: 67,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_38",
    name: "\u95F2\u672F38",
    affinity: "shade",
    power: 68,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_39",
    name: "\u95F2\u672F39",
    affinity: "light",
    power: 69,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_40",
    name: "\u95F2\u672F40",
    affinity: "flame",
    power: 30,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_41",
    name: "\u95F2\u672F41",
    affinity: "tide",
    power: 31,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_42",
    name: "\u95F2\u672F42",
    affinity: "stone",
    power: 32,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_43",
    name: "\u95F2\u672F43",
    affinity: "wood",
    power: 33,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_44",
    name: "\u95F2\u672F44",
    affinity: "bolt",
    power: 34,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_45",
    name: "\u95F2\u672F45",
    affinity: "frost",
    power: 35,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_46",
    name: "\u95F2\u672F46",
    affinity: "shade",
    power: 36,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_47",
    name: "\u95F2\u672F47",
    affinity: "light",
    power: 37,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_48",
    name: "\u95F2\u672F48",
    affinity: "flame",
    power: 38,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_49",
    name: "\u95F2\u672F49",
    affinity: "tide",
    power: 39,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_50",
    name: "\u95F2\u672F50",
    affinity: "stone",
    power: 40,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_51",
    name: "\u95F2\u672F51",
    affinity: "wood",
    power: 41,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_52",
    name: "\u95F2\u672F52",
    affinity: "bolt",
    power: 42,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_53",
    name: "\u95F2\u672F53",
    affinity: "frost",
    power: 43,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_54",
    name: "\u95F2\u672F54",
    affinity: "shade",
    power: 44,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_55",
    name: "\u95F2\u672F55",
    affinity: "light",
    power: 45,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_56",
    name: "\u95F2\u672F56",
    affinity: "flame",
    power: 46,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_57",
    name: "\u95F2\u672F57",
    affinity: "tide",
    power: 47,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_58",
    name: "\u95F2\u672F58",
    affinity: "stone",
    power: 48,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_59",
    name: "\u95F2\u672F59",
    affinity: "wood",
    power: 49,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_60",
    name: "\u95F2\u672F60",
    affinity: "bolt",
    power: 50,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_61",
    name: "\u95F2\u672F61",
    affinity: "frost",
    power: 51,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_62",
    name: "\u95F2\u672F62",
    affinity: "shade",
    power: 52,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_63",
    name: "\u95F2\u672F63",
    affinity: "light",
    power: 53,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_64",
    name: "\u95F2\u672F64",
    affinity: "flame",
    power: 54,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_65",
    name: "\u95F2\u672F65",
    affinity: "tide",
    power: 55,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_66",
    name: "\u95F2\u672F66",
    affinity: "stone",
    power: 56,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_67",
    name: "\u95F2\u672F67",
    affinity: "wood",
    power: 57,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_68",
    name: "\u95F2\u672F68",
    affinity: "bolt",
    power: 58,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_69",
    name: "\u95F2\u672F69",
    affinity: "frost",
    power: 59,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_70",
    name: "\u95F2\u672F70",
    affinity: "shade",
    power: 60,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_71",
    name: "\u95F2\u672F71",
    affinity: "light",
    power: 61,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_72",
    name: "\u95F2\u672F72",
    affinity: "flame",
    power: 62,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_73",
    name: "\u95F2\u672F73",
    affinity: "tide",
    power: 63,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_74",
    name: "\u95F2\u672F74",
    affinity: "stone",
    power: 64,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_75",
    name: "\u95F2\u672F75",
    affinity: "wood",
    power: 65,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_76",
    name: "\u95F2\u672F76",
    affinity: "bolt",
    power: 66,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_77",
    name: "\u95F2\u672F77",
    affinity: "frost",
    power: 67,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_78",
    name: "\u95F2\u672F78",
    affinity: "shade",
    power: 68,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_79",
    name: "\u95F2\u672F79",
    affinity: "light",
    power: 69,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_80",
    name: "\u95F2\u672F80",
    affinity: "flame",
    power: 30,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_81",
    name: "\u95F2\u672F81",
    affinity: "tide",
    power: 31,
    focus: 11,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_82",
    name: "\u95F2\u672F82",
    affinity: "stone",
    power: 32,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_83",
    name: "\u95F2\u672F83",
    affinity: "wood",
    power: 33,
    focus: 13,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_84",
    name: "\u95F2\u672F84",
    affinity: "bolt",
    power: 34,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_85",
    name: "\u95F2\u672F85",
    affinity: "frost",
    power: 35,
    focus: 15,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_86",
    name: "\u95F2\u672F86",
    affinity: "shade",
    power: 36,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_87",
    name: "\u95F2\u672F87",
    affinity: "light",
    power: 37,
    focus: 17,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_88",
    name: "\u95F2\u672F88",
    affinity: "flame",
    power: 38,
    focus: 18,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_89",
    name: "\u95F2\u672F89",
    affinity: "tide",
    power: 39,
    focus: 19,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_90",
    name: "\u95F2\u672F90",
    affinity: "stone",
    power: 40,
    focus: 20,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_91",
    name: "\u95F2\u672F91",
    affinity: "wood",
    power: 41,
    focus: 21,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_92",
    name: "\u95F2\u672F92",
    affinity: "bolt",
    power: 42,
    focus: 22,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_93",
    name: "\u95F2\u672F93",
    affinity: "frost",
    power: 43,
    focus: 23,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_94",
    name: "\u95F2\u672F94",
    affinity: "shade",
    power: 44,
    focus: 24,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_95",
    name: "\u95F2\u672F95",
    affinity: "light",
    power: 45,
    focus: 25,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "catalog_art_96",
    name: "\u95F2\u672F96",
    affinity: "flame",
    power: 46,
    focus: 10,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "kiln_gate",
    name: "\u7A91\u95E8",
    affinity: "flame",
    power: 0,
    focus: 16,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "ember_sip",
    name: "\u4F59\u70EC\u6C72",
    affinity: "flame",
    power: 40,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "kiln_heart",
    name: "\u7076\u5FC3\u7206",
    affinity: "flame",
    power: 25,
    focus: 10,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "well_flood",
    name: "\u4E95\u6EE1",
    affinity: "tide",
    power: 0,
    focus: 12,
    effects: [
      {
        kind: "heal",
        ratio: 0.5
      }
    ]
  },
  {
    id: "triple_tide",
    name: "\u6F6E\u4E09\u53E0",
    affinity: "tide",
    power: 20,
    focus: 8,
    effects: [
      {
        kind: "damage",
        hits: 3
      }
    ]
  },
  {
    id: "mire_toxin",
    name: "\u6D4A\u6CBC",
    affinity: "tide",
    power: 30,
    focus: 16,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "poison",
        chance: 1
      }
    ]
  },
  {
    id: "stele_press",
    name: "\u7891\u538B",
    affinity: "stone",
    power: 0,
    focus: 16,
    effects: [
      {
        kind: "stage",
        stat: "def",
        delta: 1,
        on: "user"
      }
    ]
  },
  {
    id: "cliff_fang",
    name: "\u88C2\u5D16\u7259",
    affinity: "stone",
    power: 55,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "mount_palm",
    name: "\u9547\u5CB3\u638C",
    affinity: "stone",
    power: 70,
    focus: 8,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "peach_rain",
    name: "\u6843\u523A\u96E8",
    affinity: "wood",
    power: 25,
    focus: 12,
    effects: [
      {
        kind: "damage",
        hits: 2
      }
    ]
  },
  {
    id: "grove_breath",
    name: "\u6797\u606F",
    affinity: "wood",
    power: 0,
    focus: 12,
    effects: [
      {
        kind: "heal",
        ratio: 0.4
      }
    ]
  },
  {
    id: "vine_bind",
    name: "\u8513\u7F1A",
    affinity: "wood",
    power: 0,
    focus: 16,
    effects: [
      {
        kind: "stage",
        stat: "atk",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "gold_thread",
    name: "\u91D1\u7EBF\u523A",
    affinity: "bolt",
    power: 50,
    focus: 16,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "numb_web",
    name: "\u9EBB\u7EDC",
    affinity: "bolt",
    power: 35,
    focus: 12,
    effects: [
      {
        kind: "damage"
      },
      {
        kind: "status",
        status: "paralyze",
        chance: 1
      }
    ]
  },
  {
    id: "frost_seal",
    name: "\u971C\u5C01",
    affinity: "frost",
    power: 0,
    focus: 16,
    effects: [
      {
        kind: "stage",
        stat: "spd",
        delta: -1,
        on: "target"
      }
    ]
  },
  {
    id: "cold_tooth",
    name: "\u5BD2\u9F7F",
    affinity: "frost",
    power: 55,
    focus: 14,
    effects: [
      {
        kind: "damage"
      }
    ]
  },
  {
    id: "shade_stand",
    name: "\u5F71\u66FF",
    affinity: "shade",
    power: 0,
    focus: 10,
    effects: [
      {
        kind: "substitute"
      }
    ]
  },
  {
    id: "ink_sip",
    name: "\u58A8\u566C",
    affinity: "shade",
    power: 40,
    focus: 12,
    effects: [
      {
        kind: "drain",
        ratio: 0.5
      }
    ]
  },
  {
    id: "lamp_guard",
    name: "\u706F\u5B88",
    affinity: "light",
    power: 0,
    focus: 16,
    effects: [
      {
        kind: "guard"
      }
    ]
  },
  {
    id: "pale_blade",
    name: "\u7693\u5203",
    affinity: "light",
    power: 60,
    focus: 12,
    effects: [
      {
        kind: "damage"
      }
    ]
  }
];

// ../core/src/tables/boons.json
var boons_default = [
  {
    id: "iron_claw",
    name: "\u94C1\u722A",
    kind: "atk",
    value: 4,
    weight: 10,
    tier: "fan"
  },
  {
    id: "ox_hide",
    name: "\u725B\u76AE",
    kind: "def",
    value: 4,
    weight: 10,
    tier: "fan"
  },
  {
    id: "swift_talisman",
    name: "\u75BE\u7B26",
    kind: "spd",
    value: 4,
    weight: 8,
    tier: "fan"
  },
  {
    id: "gourd_life",
    name: "\u547D\u846B",
    kind: "hp",
    value: 12,
    weight: 10,
    tier: "fan"
  },
  {
    id: "binder_thread",
    name: "\u7F1A\u7EBF",
    kind: "catch",
    value: 0.08,
    weight: 8,
    tier: "fan"
  },
  {
    id: "coin_toad",
    name: "\u91D1\u87FE",
    kind: "gold",
    value: 20,
    weight: 8,
    tier: "fan"
  },
  {
    id: "lesson_scroll",
    name: "\u8BFE\u5377",
    kind: "exp",
    value: 0.15,
    weight: 8,
    tier: "fan"
  },
  {
    id: "small_draught",
    name: "\u5C0F\u836F",
    kind: "potion",
    value: 20,
    weight: 0,
    tier: "fan"
  },
  {
    id: "flame_seal",
    name: "\u708E\u5370",
    kind: "atk",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "tide_seal",
    name: "\u6F6E\u5370",
    kind: "atk",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "wood_seal",
    name: "\u6728\u5370",
    kind: "def",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "stone_seal",
    name: "\u5CA9\u5370",
    kind: "def",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "bolt_seal",
    name: "\u9706\u5370",
    kind: "spd",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "frost_seal",
    name: "\u971C\u5370",
    kind: "atk",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "shade_seal",
    name: "\u5F71\u5370",
    kind: "atk",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "light_seal",
    name: "\u5149\u5370",
    kind: "atk",
    value: 6,
    weight: 6,
    tier: "fan"
  },
  {
    id: "thick_gourd",
    name: "\u539A\u846B",
    kind: "hp",
    value: 20,
    weight: 5,
    tier: "shang"
  },
  {
    id: "silver_toad",
    name: "\u94F6\u87FE",
    kind: "gold",
    value: 40,
    weight: 5,
    tier: "shang"
  },
  {
    id: "master_scroll",
    name: "\u5E08\u5377",
    kind: "exp",
    value: 0.25,
    weight: 5,
    tier: "shang"
  },
  {
    id: "spirit_snare",
    name: "\u7075\u5957",
    kind: "catch",
    value: 0.15,
    weight: 5,
    tier: "shang"
  },
  {
    id: "temple_bell",
    name: "\u5BFA\u949F",
    kind: "def",
    value: 8,
    weight: 4,
    tier: "shang"
  },
  {
    id: "wind_flag",
    name: "\u98CE\u65D7",
    kind: "spd",
    value: 8,
    weight: 4,
    tier: "shang"
  },
  {
    id: "battle_drum",
    name: "\u6218\u9F13",
    kind: "atk",
    value: 8,
    weight: 4,
    tier: "te"
  },
  {
    id: "long_life",
    name: "\u957F\u547D",
    kind: "hp",
    value: 28,
    weight: 3,
    tier: "te"
  },
  {
    id: "thunder_banner",
    name: "\u9706\u7E9B",
    kind: "spd",
    value: 8,
    weight: 3,
    tier: "te"
  },
  {
    id: "iron_pagoda",
    name: "\u94C1\u5854",
    kind: "def",
    value: 8,
    weight: 3,
    tier: "te"
  },
  {
    id: "fate_knot",
    name: "\u7F18\u7ED3",
    kind: "catch",
    value: 0.2,
    weight: 3,
    tier: "qi"
  },
  {
    id: "ley_chart",
    name: "\u5C71\u6CB3\u56FE",
    kind: "map",
    value: 1,
    weight: 3,
    tier: "qi"
  },
  {
    id: "soul_glass",
    name: "\u9B42\u9274",
    kind: "hp",
    value: 32,
    weight: 3,
    tier: "qi"
  },
  {
    id: "void_latch",
    name: "\u52AB\u6263",
    kind: "atk",
    value: 12,
    weight: 1,
    tier: "jie"
  },
  {
    id: "lure_fan",
    name: "\u51E1\u9975",
    kind: "lure",
    value: 0.1,
    weight: 4,
    tier: "fan"
  },
  {
    id: "lure_shang",
    name: "\u4E0A\u9975",
    kind: "lure",
    value: 0.25,
    weight: 3,
    tier: "shang"
  },
  {
    id: "catalog_boon_1",
    name: "\u95F2\u7F181",
    kind: "def",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_2",
    name: "\u95F2\u7F182",
    kind: "spd",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_3",
    name: "\u95F2\u7F183",
    kind: "hp",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_4",
    name: "\u95F2\u7F184",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_5",
    name: "\u95F2\u7F185",
    kind: "gold",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_6",
    name: "\u95F2\u7F186",
    kind: "exp",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_7",
    name: "\u95F2\u7F187",
    kind: "atk",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_8",
    name: "\u95F2\u7F188",
    kind: "def",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_9",
    name: "\u95F2\u7F189",
    kind: "spd",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_10",
    name: "\u95F2\u7F1810",
    kind: "hp",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_11",
    name: "\u95F2\u7F1811",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_12",
    name: "\u95F2\u7F1812",
    kind: "gold",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_13",
    name: "\u95F2\u7F1813",
    kind: "exp",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_14",
    name: "\u95F2\u7F1814",
    kind: "atk",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_15",
    name: "\u95F2\u7F1815",
    kind: "def",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_16",
    name: "\u95F2\u7F1816",
    kind: "spd",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_17",
    name: "\u95F2\u7F1817",
    kind: "hp",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_18",
    name: "\u95F2\u7F1818",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_19",
    name: "\u95F2\u7F1819",
    kind: "gold",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_20",
    name: "\u95F2\u7F1820",
    kind: "exp",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_21",
    name: "\u95F2\u7F1821",
    kind: "atk",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_22",
    name: "\u95F2\u7F1822",
    kind: "def",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_23",
    name: "\u95F2\u7F1823",
    kind: "spd",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_24",
    name: "\u95F2\u7F1824",
    kind: "hp",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_25",
    name: "\u95F2\u7F1825",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_26",
    name: "\u95F2\u7F1826",
    kind: "gold",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_27",
    name: "\u95F2\u7F1827",
    kind: "exp",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_28",
    name: "\u95F2\u7F1828",
    kind: "atk",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_29",
    name: "\u95F2\u7F1829",
    kind: "def",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_30",
    name: "\u95F2\u7F1830",
    kind: "spd",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_31",
    name: "\u95F2\u7F1831",
    kind: "hp",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_32",
    name: "\u95F2\u7F1832",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_33",
    name: "\u95F2\u7F1833",
    kind: "gold",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_34",
    name: "\u95F2\u7F1834",
    kind: "exp",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_35",
    name: "\u95F2\u7F1835",
    kind: "atk",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_36",
    name: "\u95F2\u7F1836",
    kind: "def",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_37",
    name: "\u95F2\u7F1837",
    kind: "spd",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_38",
    name: "\u95F2\u7F1838",
    kind: "hp",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_39",
    name: "\u95F2\u7F1839",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_40",
    name: "\u95F2\u7F1840",
    kind: "gold",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_41",
    name: "\u95F2\u7F1841",
    kind: "exp",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_42",
    name: "\u95F2\u7F1842",
    kind: "atk",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_43",
    name: "\u95F2\u7F1843",
    kind: "def",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_44",
    name: "\u95F2\u7F1844",
    kind: "spd",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_45",
    name: "\u95F2\u7F1845",
    kind: "hp",
    value: 7,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_46",
    name: "\u95F2\u7F1846",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_47",
    name: "\u95F2\u7F1847",
    kind: "gold",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_48",
    name: "\u95F2\u7F1848",
    kind: "exp",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_49",
    name: "\u95F2\u7F1849",
    kind: "atk",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_50",
    name: "\u95F2\u7F1850",
    kind: "def",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_51",
    name: "\u95F2\u7F1851",
    kind: "spd",
    value: 5,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_52",
    name: "\u95F2\u7F1852",
    kind: "hp",
    value: 6,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_53",
    name: "\u95F2\u7F1853",
    kind: "catch",
    value: 0.02,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_54",
    name: "\u95F2\u7F1854",
    kind: "gold",
    value: 8,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_55",
    name: "\u95F2\u7F1855",
    kind: "exp",
    value: 9,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_56",
    name: "\u95F2\u7F1856",
    kind: "atk",
    value: 2,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_57",
    name: "\u95F2\u7F1857",
    kind: "def",
    value: 3,
    weight: 2,
    tier: "fan"
  },
  {
    id: "catalog_boon_58",
    name: "\u95F2\u7F1858",
    kind: "spd",
    value: 4,
    weight: 2,
    tier: "fan"
  },
  {
    id: "soul_return",
    name: "\u8FD8\u9B42",
    kind: "revive",
    value: 1,
    weight: 0,
    tier: "fan"
  },
  {
    id: "seal_pouch",
    name: "\u51E1\u9547\u5323",
    kind: "sealPack",
    value: 5,
    weight: 4,
    tier: "fan"
  },
  {
    id: "sanctify_cuff",
    name: "\u663E\u5723\u956F",
    kind: "form",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "colossus_band",
    name: "\u5DE8\u7075\u5E26",
    kind: "form",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "hidden_pact_charm",
    name: "\u9690\u5951\u7B26",
    kind: "hiddenPact",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "seal_pouch_shang",
    name: "\u4E0A\u9547\u5323",
    kind: "sealPack",
    value: 4,
    weight: 3,
    tier: "shang",
    slot: 1
  },
  {
    id: "seal_pouch_te",
    name: "\u7279\u9547\u5323",
    kind: "sealPack",
    value: 3,
    weight: 2,
    tier: "te",
    slot: 2
  },
  {
    id: "seal_pouch_qi",
    name: "\u5947\u9547\u5323",
    kind: "sealPack",
    value: 2,
    weight: 1,
    tier: "qi",
    slot: 3
  },
  {
    id: "seal_pouch_jie",
    name: "\u52AB\u9547\u5323",
    kind: "sealPack",
    value: 1,
    weight: 1,
    tier: "jie",
    slot: 4
  },
  {
    id: "cleanse_talisman",
    name: "\u51C0\u4F53",
    kind: "cleanse",
    value: 1,
    weight: 4,
    tier: "fan"
  },
  {
    id: "ether_dew",
    name: "\u7075\u9732",
    kind: "ether",
    value: 10,
    weight: 4,
    tier: "fan"
  },
  {
    id: "rare_sugar",
    name: "\u7A00\u7CD6",
    kind: "candy",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "party_sugar",
    name: "\u4F17\u7CD6",
    kind: "candy",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "party"
  },
  {
    id: "sugar_jar",
    name: "\u7CD6\u74EE",
    kind: "candy",
    value: 10,
    weight: 2,
    tier: "te",
    tag: "jar"
  },
  {
    id: "bone_dose_atk",
    name: "\u653B\u9AA8\u836F",
    kind: "vitamin",
    value: 1,
    weight: 3,
    tier: "shang",
    tag: "atk"
  },
  {
    id: "temper_mint",
    name: "\u6027\u7075\u4E39",
    kind: "mint",
    value: 1,
    weight: 3,
    tier: "shang",
    tag: "fierce"
  },
  {
    id: "focus_up",
    name: "\u7075\u529B\u5347",
    kind: "ppUp",
    value: 5,
    weight: 4,
    tier: "fan"
  },
  {
    id: "focus_full",
    name: "\u7075\u529B\u6EE1",
    kind: "ppMax",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "war_hit",
    name: "\u547D\u4E2D\u7B26",
    kind: "warToken",
    value: 5,
    weight: 4,
    tier: "fan",
    tag: "hit"
  },
  {
    id: "war_atk",
    name: "\u653B\u6218\u7B26",
    kind: "warToken",
    value: 5,
    weight: 4,
    tier: "fan",
    tag: "atk"
  },
  {
    id: "war_crit",
    name: "\u4F1A\u5FC3\u7B26",
    kind: "warToken",
    value: 5,
    weight: 3,
    tier: "shang",
    tag: "crit"
  },
  {
    id: "lure_te",
    name: "\u7279\u9975",
    kind: "lure",
    value: 10,
    weight: 2,
    tier: "te"
  },
  {
    id: "lure_gold",
    name: "\u91D1\u9975",
    kind: "lure",
    value: 10,
    weight: 1,
    tier: "qi"
  },
  {
    id: "tm_fan",
    name: "\u51E1\u79D8\u5377",
    kind: "tm",
    value: 1,
    weight: 4,
    tier: "fan"
  },
  {
    id: "tm_shang",
    name: "\u4E0A\u79D8\u5377",
    kind: "tm",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "evo_dust",
    name: "\u5316\u5C18",
    kind: "evolve",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "sanctify_stone",
    name: "\u663E\u5723\u77F3",
    kind: "formItem",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "sanctify"
  },
  {
    id: "colossus_shroom",
    name: "\u5DE8\u7075\u83C7",
    kind: "formItem",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "colossus"
  },
  {
    id: "apex_crystal",
    name: "\u7075\u6781\u6676",
    kind: "formItem",
    value: 1,
    weight: 1,
    tier: "qi",
    tag: "apex"
  },
  {
    id: "voucher_fan",
    name: "\u51E1\u5B75\u5238",
    kind: "voucher",
    value: 1,
    weight: 8,
    tier: "fan",
    tag: "fan"
  },
  {
    id: "voucher_shang",
    name: "\u4E0A\u5B75\u5238",
    kind: "voucher",
    value: 1,
    weight: 4,
    tier: "shang",
    tag: "shang"
  },
  {
    id: "voucher_te",
    name: "\u7279\u5B75\u5238",
    kind: "voucher",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "te"
  },
  {
    id: "fruit_heal",
    name: "\u56DE\u8840\u679C",
    kind: "fruit",
    value: 2,
    weight: 4,
    tier: "fan"
  },
  {
    id: "fruit_cleanse",
    name: "\u51C0\u4F53\u679C",
    kind: "fruit",
    value: 2,
    weight: 3,
    tier: "fan"
  },
  {
    id: "fruit_focus",
    name: "\u8865\u7075\u679C",
    kind: "fruit",
    value: 2,
    weight: 3,
    tier: "fan"
  },
  {
    id: "fruit_pinch",
    name: "\u6025\u667A\u679C",
    kind: "fruit",
    value: 3,
    weight: 3,
    tier: "shang"
  },
  {
    id: "type_boost_flame",
    name: "\u708E\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "flame"
  },
  {
    id: "type_boost_tide",
    name: "\u6F6E\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "tide"
  },
  {
    id: "type_boost_stone",
    name: "\u5CA9\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "stone"
  },
  {
    id: "type_boost_wood",
    name: "\u6728\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "wood"
  },
  {
    id: "type_boost_bolt",
    name: "\u9706\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "bolt"
  },
  {
    id: "type_boost_frost",
    name: "\u971C\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "frost"
  },
  {
    id: "type_boost_shade",
    name: "\u5F71\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "shade"
  },
  {
    id: "type_boost_light",
    name: "\u5149\u50AC",
    kind: "typeBoost",
    value: 20,
    weight: 3,
    tier: "shang",
    tag: "light"
  },
  {
    id: "species_boost_zao_li",
    name: "\u7076\u72F8\u50AC",
    kind: "speciesBoost",
    value: 20,
    weight: 2,
    tier: "te",
    tag: "zao_li"
  },
  {
    id: "leftover_meal",
    name: "\u5269\u996D",
    kind: "charm",
    value: 1,
    weight: 3,
    tier: "fan",
    tag: "meal"
  },
  {
    id: "focus_knot",
    name: "\u7126\u70B9",
    kind: "charm",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "momentum_band",
    name: "\u6C14\u52BF",
    kind: "charm",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "king_bead",
    name: "\u738B\u8005",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "shell_chime",
    name: "\u58F3\u94C3",
    kind: "charm",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "soothe_chime",
    name: "\u5B89\u629A\u94C3",
    kind: "charm",
    value: 1,
    weight: 3,
    tier: "fan"
  },
  {
    id: "temper_dew",
    name: "\u6027\u7075\u9732",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "spirit_mirror",
    name: "\u955C",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "wide_mirror",
    name: "\u5E7F\u955C",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "revive_seed",
    name: "\u8FD8\u9B42\u79CD",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "relay_rod",
    name: "\u63A5\u529B\u68D2",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "grip_nail",
    name: "\u652B\u722A",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "first_nail",
    name: "\u5148\u5236\u722A",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "burn_bead",
    name: "\u707C\u73E0",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "toxic_bead",
    name: "\u6BD2\u73E0",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "shang"
  },
  {
    id: "young_bone",
    name: "\u672A\u5316\u9AA8",
    kind: "charm",
    value: 1,
    weight: 1,
    tier: "qi"
  },
  {
    id: "lost_swallow",
    name: "\u8FF7\u9014\u541E",
    kind: "charm",
    value: 1,
    weight: 1,
    tier: "jie",
    tag: "lost_swallow"
  },
  {
    id: "multi_mirror",
    name: "\u591A\u51FB\u955C",
    kind: "charm",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "lock_casket",
    name: "\u5C01\u5323",
    kind: "passive",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "lock"
  },
  {
    id: "coin_charm",
    name: "\u91D1\u94B1\u7B26",
    kind: "passive",
    value: 1,
    weight: 4,
    tier: "fan",
    tag: "gold"
  },
  {
    id: "exp_share",
    name: "\u7ECF\u9A8C\u5747\u6CBE",
    kind: "exp",
    value: 1,
    weight: 4,
    tier: "fan"
  },
  {
    id: "exp_balance",
    name: "\u7ECF\u9A8C\u5E73\u8861",
    kind: "exp",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "exp_charm",
    name: "\u7ECF\u9A8C\u7B26",
    kind: "exp",
    value: 1,
    weight: 4,
    tier: "fan"
  },
  {
    id: "exp_charm_shang",
    name: "\u7ECF\u9A8C\u4E0A\u7B26",
    kind: "exp",
    value: 1,
    weight: 3,
    tier: "shang"
  },
  {
    id: "exp_charm_gold",
    name: "\u7ECF\u9A8C\u91D1\u7B26",
    kind: "exp",
    value: 1,
    weight: 2,
    tier: "te"
  },
  {
    id: "shiny_charm",
    name: "\u5F02\u76F8\u7B26",
    kind: "passive",
    value: 2,
    weight: 2,
    tier: "te",
    tag: "shiny"
  },
  {
    id: "bone_mirror",
    name: "\u9AA8\u76F8\u955C",
    kind: "passive",
    value: 1,
    weight: 2,
    tier: "te",
    tag: "bone"
  },
  {
    id: "apex_vessel",
    name: "\u7075\u6781\u5668",
    kind: "passive",
    value: 1,
    weight: 1,
    tier: "qi",
    tag: "apex"
  },
  {
    id: "fruit_pouch",
    name: "\u679C\u888B",
    kind: "passive",
    value: 1,
    weight: 3,
    tier: "shang",
    tag: "fruit"
  },
  {
    id: "heal_charm",
    name: "\u6108\u7B26",
    kind: "passive",
    value: 1,
    weight: 3,
    tier: "fan",
    tag: "heal"
  },
  {
    id: "catch_charm",
    name: "\u6355\u6349\u7B26",
    kind: "catch",
    value: 0.2,
    weight: 2,
    tier: "te"
  },
  {
    id: "golden_slot",
    name: "\u91D1\u5951\u69FD",
    kind: "passive",
    value: 1,
    weight: 2,
    tier: "qi",
    tag: "slot"
  }
];

// ../core/src/tables/pacts.json
var pacts_default = [
  {
    id: "hearth_watch",
    name: "\u5B88\u7076",
    description: "\u708E\u4F24\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.2
      }
    ],
    hiddenHooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.5
      },
      {
        when: "take",
        mul: 0.9
      }
    ]
  },
  {
    id: "cistern_lurk",
    name: "\u4F0F\u4E95",
    description: "\u6F6E\u4F24\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.2
      }
    ]
  },
  {
    id: "grove_ward",
    name: "\u5B88\u793E",
    description: "\u6728\u9632\u5FAE\u589E",
    hooks: [
      {
        when: "take",
        mul: 0.95
      }
    ]
  },
  {
    id: "bedrock",
    name: "\u76D8\u77F3",
    description: "\u5CA9\u9632\u5FAE\u589E",
    hooks: [
      {
        when: "take",
        mul: 0.95
      }
    ]
  },
  {
    id: "storm_silk",
    name: "\u96F7\u4E1D",
    description: "\u9706\u901F\u5FAE\u589E",
    hooks: [
      {
        when: "switchIn",
        stat: "spd",
        delta: 1
      }
    ]
  },
  {
    id: "winter_husk",
    name: "\u51AC\u8327",
    description: "\u971C\u4F24\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.2
      }
    ]
  },
  {
    id: "night_ledger",
    name: "\u591C\u7C3F",
    description: "\u5F71\u4F24\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.2
      }
    ]
  },
  {
    id: "lantern_vow",
    name: "\u706F\u8A93",
    description: "\u5149\u4F24\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.2
      }
    ]
  },
  {
    id: "kiln_heart",
    name: "\u7A91\u5FC3",
    description: "\u708E\u5CA9\u53CC\u4FEE",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.1
      },
      {
        when: "deal",
        affinity: "stone",
        mul: 1.1
      }
    ]
  },
  {
    id: "lotus_drift",
    name: "\u840D\u8E2A",
    description: "\u6F6E\u6728\u53CC\u4FEE",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.1
      },
      {
        when: "deal",
        affinity: "wood",
        mul: 1.1
      }
    ]
  },
  {
    id: "folded_night",
    name: "\u6298\u591C",
    description: "\u5F71\u971C\u53CC\u4FEE",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.1
      },
      {
        when: "deal",
        affinity: "frost",
        mul: 1.1
      }
    ]
  },
  {
    id: "bell_oath",
    name: "\u94C3\u8A93",
    description: "\u5149\u9706\u53CC\u4FEE",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.1
      },
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.1
      }
    ]
  },
  {
    id: "ruin_echo",
    name: "\u589F\u54CD",
    description: "\u9547\u589F\u51FA\u6218\u52A0\u6210",
    hooks: [
      {
        when: "deal",
        mul: 1.05
      }
    ]
  },
  {
    id: "wild_wind",
    name: "\u91CE\u98CE",
    description: "\u91CE\u539F\u51FA\u6218\u52A0\u6210",
    hooks: [
      {
        when: "deal",
        mul: 1.05
      }
    ]
  },
  {
    id: "deep_shade",
    name: "\u5BC6\u836B",
    description: "\u5BC6\u6797\u51FA\u6218\u52A0\u6210",
    hooks: [
      {
        when: "deal",
        mul: 1.05
      }
    ]
  },
  {
    id: "city_ward",
    name: "\u574A\u536B",
    description: "\u53D7\u51FB\u51CF\u514D\u5FAE\u5F31",
    hooks: [
      {
        when: "take",
        mul: 0.9
      }
    ]
  },
  {
    id: "catalog_pact_1",
    name: "\u6F6E\u7EB91",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_2",
    name: "\u5CA9\u7EB92",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_3",
    name: "\u6728\u7EB93",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_4",
    name: "\u9706\u7EB94",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_5",
    name: "\u971C\u7EB95",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_6",
    name: "\u5F71\u7EB96",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_7",
    name: "\u5149\u7EB97",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_8",
    name: "\u708E\u7EB98",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_9",
    name: "\u6F6E\u7EB99",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_10",
    name: "\u5CA9\u7EB910",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_11",
    name: "\u6728\u7EB911",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_12",
    name: "\u9706\u7EB912",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_13",
    name: "\u971C\u7EB913",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_14",
    name: "\u5F71\u7EB914",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_15",
    name: "\u5149\u7EB915",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_16",
    name: "\u708E\u7EB916",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_17",
    name: "\u6F6E\u7EB917",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_18",
    name: "\u5CA9\u7EB918",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_19",
    name: "\u6728\u7EB919",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_20",
    name: "\u9706\u7EB920",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_21",
    name: "\u971C\u7EB921",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_22",
    name: "\u5F71\u7EB922",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_23",
    name: "\u5149\u7EB923",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_24",
    name: "\u708E\u7EB924",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_25",
    name: "\u6F6E\u7EB925",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_26",
    name: "\u5CA9\u7EB926",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_27",
    name: "\u6728\u7EB927",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_28",
    name: "\u9706\u7EB928",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_29",
    name: "\u971C\u7EB929",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_30",
    name: "\u5F71\u7EB930",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_31",
    name: "\u5149\u7EB931",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_32",
    name: "\u708E\u7EB932",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_33",
    name: "\u6F6E\u7EB933",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_34",
    name: "\u5CA9\u7EB934",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_35",
    name: "\u6728\u7EB935",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_36",
    name: "\u9706\u7EB936",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_37",
    name: "\u971C\u7EB937",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_38",
    name: "\u5F71\u7EB938",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_39",
    name: "\u5149\u7EB939",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_40",
    name: "\u708E\u7EB940",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_41",
    name: "\u6F6E\u7EB941",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_42",
    name: "\u5CA9\u7EB942",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_43",
    name: "\u6728\u7EB943",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_44",
    name: "\u9706\u7EB944",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_45",
    name: "\u971C\u7EB945",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_46",
    name: "\u5F71\u7EB946",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_47",
    name: "\u5149\u7EB947",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_48",
    name: "\u708E\u7EB948",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_49",
    name: "\u6F6E\u7EB949",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_50",
    name: "\u5CA9\u7EB950",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_51",
    name: "\u6728\u7EB951",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_52",
    name: "\u9706\u7EB952",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_53",
    name: "\u971C\u7EB953",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_54",
    name: "\u5F71\u7EB954",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_55",
    name: "\u5149\u7EB955",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_56",
    name: "\u708E\u7EB956",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_57",
    name: "\u6F6E\u7EB957",
    description: "\u6F6E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "tide",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_58",
    name: "\u5CA9\u7EB958",
    description: "\u5CA9\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "stone",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_59",
    name: "\u6728\u7EB959",
    description: "\u6728\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "wood",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_60",
    name: "\u9706\u7EB960",
    description: "\u9706\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "bolt",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_61",
    name: "\u971C\u7EB961",
    description: "\u971C\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "frost",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_62",
    name: "\u5F71\u7EB962",
    description: "\u5F71\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "shade",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_63",
    name: "\u5149\u7EB963",
    description: "\u5149\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "light",
        mul: 1.05
      }
    ]
  },
  {
    id: "catalog_pact_64",
    name: "\u708E\u7EB964",
    description: "\u708E\u7CFB\u5FAE\u589E",
    hooks: [
      {
        when: "deal",
        affinity: "flame",
        mul: 1.05
      }
    ]
  }
];

// ../core/src/tables/realms.json
var realms_default = [
  {
    id: "town_ruins",
    name: "\u9547\u589F",
    spiritIds: ["zao_li", "jing_zhu", "dian_zhu", "mo_mao", "deng_e", "yao_shu", "dan_li", "ye_ti", "tao_quan"]
  },
  {
    id: "wilds",
    name: "\u91CE\u539F",
    spiritIds: ["quan_ji", "luan_shi", "pi_li", "jin_hui", "tong_ling", "he_bo_cong", "zhang_yan", "lei_ying", "ming_duo"]
  },
  {
    id: "woods",
    name: "\u5BC6\u6797",
    spiritIds: ["tao_geng", "nuo_mian", "shuang_ming", "ping_yu", "zhi_ren", "bing_can", "he_hun", "jian_ying", "she_mu"]
  },
  {
    id: "market",
    name: "\u574A\u5E02",
    spiritIds: ["dian_zhu", "mo_mao", "deng_e", "yao_shu", "tong_ling", "jin_hui", "tao_quan", "dan_li", "ye_ti"]
  },
  {
    id: "marsh",
    name: "\u6CB3\u6CFD",
    spiritIds: ["jing_zhu", "quan_ji", "ping_yu", "he_hun", "he_bo_cong", "lian_xin", "shuang_ming", "bing_can", "tao_geng"]
  },
  {
    id: "waste",
    name: "\u8352\u539F",
    spiritIds: ["luan_shi", "zhang_yan", "zhen_yue", "yao_shu", "tao_quan", "dan_zao", "zao_li", "dan_li", "huo_de_li"]
  },
  {
    id: "foothill",
    name: "\u5C71\u8179",
    spiritIds: ["zhang_yan", "zhen_yue", "pi_li", "lei_ying", "nuo_mian", "she_mu", "luan_shi", "zhi_ren", "jian_ying"]
  },
  {
    id: "shrine",
    name: "\u793E\u575B",
    spiritIds: ["tao_geng", "nuo_mian", "she_mu", "deng_e", "jin_hui", "yao_lun", "tong_ling", "ming_duo", "jing_zhong"]
  },
  {
    id: "cavern",
    name: "\u6D1E\u7A9F",
    spiritIds: ["mo_mao", "ye_ti", "wu_mian", "zhi_ren", "jian_ying", "zang_shu", "luan_shi", "zhang_yan", "dian_zhu"]
  },
  {
    id: "snow",
    name: "\u96EA\u539F",
    spiritIds: ["shuang_ming", "bing_can", "xuan_dong", "zhi_ren", "jian_ying", "zang_shu", "ping_yu", "he_hun", "nuo_mian"]
  },
  {
    id: "tide",
    name: "\u6F6E\u6C50",
    spiritIds: ["jing_zhu", "quan_ji", "he_bo_cong", "ping_yu", "he_hun", "lian_xin", "shuang_ming", "bing_can", "xuan_dong"]
  },
  {
    id: "void",
    name: "\u5F52\u589F",
    spiritIds: ["huo_de_li", "he_bo_cong", "she_mu", "zhen_yue", "lei_ying", "xuan_dong", "wu_mian", "yao_lun", "jing_zhong"]
  }
];

// ../core/src/tables/spirits.json
var spirits_default = [
  {
    id: "zao_li",
    name: "\u7076\u72F8",
    affinities: [
      "flame"
    ],
    baseHp: 36,
    baseAtk: 20,
    baseDef: 14,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    evolveTo: "dan_li",
    starter: true,
    realm: "town_ruins"
  },
  {
    id: "dan_li",
    name: "\u4E39\u72F8",
    affinities: [
      "flame"
    ],
    baseHp: 52,
    baseAtk: 28,
    baseDef: 20,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "kiln_burst",
      "ash_veil",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    evolveTo: "huo_de_li",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "huo_de_li",
    name: "\u706B\u5FB7\u540F",
    affinities: [
      "flame"
    ],
    baseHp: 74,
    baseAtk: 38,
    baseDef: 28,
    baseSpd: 30,
    artIds: [
      "kiln_burst",
      "cinder_claw",
      "ash_veil",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "jing_zhu",
    name: "\u4E95\u86DB",
    affinities: [
      "tide"
    ],
    baseHp: 34,
    baseAtk: 18,
    baseDef: 16,
    baseSpd: 20,
    artIds: [
      "well_thread",
      "drip_fang",
      "tide_lash",
      "cistern_pull"
    ],
    pactId: "cistern_lurk",
    evolveTo: "quan_ji",
    starter: true,
    realm: "town_ruins"
  },
  {
    id: "quan_ji",
    name: "\u6CC9\u59EC",
    affinities: [
      "tide"
    ],
    baseHp: 50,
    baseAtk: 26,
    baseDef: 22,
    baseSpd: 26,
    artIds: [
      "well_thread",
      "tide_lash",
      "drip_fang",
      "cistern_pull"
    ],
    pactId: "cistern_lurk",
    evolveTo: "he_bo_cong",
    starter: false,
    realm: "wilds"
  },
  {
    id: "he_bo_cong",
    name: "\u6CB3\u4F2F\u4ECE\u4E8B",
    affinities: [
      "tide"
    ],
    baseHp: 72,
    baseAtk: 34,
    baseDef: 30,
    baseSpd: 32,
    artIds: [
      "tide_lash",
      "well_thread",
      "drip_fang",
      "cistern_pull"
    ],
    pactId: "cistern_lurk",
    starter: false,
    realm: "wilds"
  },
  {
    id: "tao_geng",
    name: "\u6843\u6897",
    affinities: [
      "wood"
    ],
    baseHp: 38,
    baseAtk: 16,
    baseDef: 20,
    baseSpd: 14,
    artIds: [
      "peach_strike",
      "ward_bark",
      "mask_slam",
      "root_snare"
    ],
    pactId: "grove_ward",
    evolveTo: "nuo_mian",
    starter: true,
    realm: "woods"
  },
  {
    id: "nuo_mian",
    name: "\u50A9\u9762",
    affinities: [
      "wood"
    ],
    baseHp: 56,
    baseAtk: 24,
    baseDef: 28,
    baseSpd: 18,
    artIds: [
      "peach_strike",
      "mask_slam",
      "ward_bark",
      "root_snare"
    ],
    pactId: "grove_ward",
    evolveTo: "she_mu",
    starter: false,
    realm: "woods"
  },
  {
    id: "she_mu",
    name: "\u793E\u6728",
    affinities: [
      "wood"
    ],
    baseHp: 80,
    baseAtk: 32,
    baseDef: 38,
    baseSpd: 22,
    artIds: [
      "mask_slam",
      "ward_bark",
      "peach_strike",
      "root_snare"
    ],
    pactId: "grove_ward",
    starter: false,
    realm: "woods"
  },
  {
    id: "luan_shi",
    name: "\u5375\u77F3\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 40,
    baseAtk: 17,
    baseDef: 22,
    baseSpd: 10,
    artIds: [
      "pebble_toss",
      "ridge_guard",
      "crag_fall",
      "millstone"
    ],
    pactId: "bedrock",
    evolveTo: "zhang_yan",
    starter: false,
    realm: "wilds"
  },
  {
    id: "zhang_yan",
    name: "\u5D82\u5CA9",
    affinities: [
      "stone"
    ],
    baseHp: 60,
    baseAtk: 25,
    baseDef: 32,
    baseSpd: 14,
    artIds: [
      "pebble_toss",
      "crag_fall",
      "ridge_guard",
      "millstone"
    ],
    pactId: "bedrock",
    evolveTo: "zhen_yue",
    starter: false,
    realm: "wilds"
  },
  {
    id: "zhen_yue",
    name: "\u9547\u5CB3\u517D",
    affinities: [
      "stone"
    ],
    baseHp: 86,
    baseAtk: 34,
    baseDef: 42,
    baseSpd: 16,
    artIds: [
      "crag_fall",
      "ridge_guard",
      "pebble_toss",
      "millstone"
    ],
    pactId: "bedrock",
    starter: false,
    realm: "wilds"
  },
  {
    id: "dian_zhu",
    name: "\u7535\u86DB",
    affinities: [
      "bolt"
    ],
    baseHp: 32,
    baseAtk: 21,
    baseDef: 12,
    baseSpd: 24,
    artIds: [
      "spark_cut",
      "static_web",
      "thunder_coil",
      "bell_spark"
    ],
    pactId: "storm_silk",
    evolveTo: "pi_li",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "pi_li",
    name: "\u9739\u96F3\u8708",
    affinities: [
      "bolt"
    ],
    baseHp: 48,
    baseAtk: 30,
    baseDef: 18,
    baseSpd: 32,
    artIds: [
      "spark_cut",
      "thunder_coil",
      "static_web",
      "bell_spark"
    ],
    pactId: "storm_silk",
    evolveTo: "lei_ying",
    starter: false,
    realm: "wilds"
  },
  {
    id: "lei_ying",
    name: "\u96F7\u516C\u6B8B\u5F71",
    affinities: [
      "bolt"
    ],
    baseHp: 68,
    baseAtk: 40,
    baseDef: 24,
    baseSpd: 40,
    artIds: [
      "thunder_coil",
      "spark_cut",
      "static_web",
      "bell_spark"
    ],
    pactId: "storm_silk",
    starter: false,
    realm: "wilds"
  },
  {
    id: "shuang_ming",
    name: "\u971C\u879F",
    affinities: [
      "frost"
    ],
    baseHp: 33,
    baseAtk: 19,
    baseDef: 15,
    baseSpd: 19,
    artIds: [
      "rime_needle",
      "chill_dust",
      "glacier_silk",
      "snow_bite"
    ],
    pactId: "winter_husk",
    evolveTo: "bing_can",
    starter: false,
    realm: "woods"
  },
  {
    id: "bing_can",
    name: "\u51B0\u8695",
    affinities: [
      "frost"
    ],
    baseHp: 50,
    baseAtk: 27,
    baseDef: 22,
    baseSpd: 24,
    artIds: [
      "rime_needle",
      "glacier_silk",
      "chill_dust",
      "snow_bite"
    ],
    pactId: "winter_husk",
    evolveTo: "xuan_dong",
    starter: false,
    realm: "woods"
  },
  {
    id: "xuan_dong",
    name: "\u7384\u51AC",
    affinities: [
      "frost"
    ],
    baseHp: 70,
    baseAtk: 36,
    baseDef: 30,
    baseSpd: 28,
    artIds: [
      "glacier_silk",
      "rime_needle",
      "chill_dust",
      "snow_bite"
    ],
    pactId: "winter_husk",
    starter: false,
    realm: "woods"
  },
  {
    id: "mo_mao",
    name: "\u58A8\u732B",
    affinities: [
      "shade"
    ],
    baseHp: 34,
    baseAtk: 22,
    baseDef: 13,
    baseSpd: 22,
    artIds: [
      "ink_swipe",
      "shade_nudge",
      "wail_mark",
      "ledger_cut"
    ],
    pactId: "night_ledger",
    evolveTo: "ye_ti",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "ye_ti",
    name: "\u591C\u557C",
    affinities: [
      "shade"
    ],
    baseHp: 50,
    baseAtk: 31,
    baseDef: 18,
    baseSpd: 28,
    artIds: [
      "ink_swipe",
      "wail_mark",
      "shade_nudge",
      "ledger_cut"
    ],
    pactId: "night_ledger",
    evolveTo: "wu_mian",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "wu_mian",
    name: "\u65E0\u9762\u7C3F\u540F",
    affinities: [
      "shade"
    ],
    baseHp: 72,
    baseAtk: 40,
    baseDef: 24,
    baseSpd: 34,
    artIds: [
      "wail_mark",
      "ink_swipe",
      "shade_nudge",
      "ledger_cut"
    ],
    pactId: "night_ledger",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "deng_e",
    name: "\u706F\u86FE",
    affinities: [
      "light"
    ],
    baseHp: 32,
    baseAtk: 18,
    baseDef: 14,
    baseSpd: 23,
    artIds: [
      "lamp_dust",
      "halo_cut",
      "solar_bead",
      "wick_flare"
    ],
    pactId: "lantern_vow",
    evolveTo: "jin_hui",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "jin_hui",
    name: "\u91D1\u8F89\u96C0",
    affinities: [
      "light"
    ],
    baseHp: 48,
    baseAtk: 27,
    baseDef: 20,
    baseSpd: 30,
    artIds: [
      "halo_cut",
      "solar_bead",
      "lamp_dust",
      "wick_flare"
    ],
    pactId: "lantern_vow",
    evolveTo: "yao_lun",
    starter: false,
    realm: "wilds"
  },
  {
    id: "yao_lun",
    name: "\u66DC\u8F6E",
    affinities: [
      "light"
    ],
    baseHp: 68,
    baseAtk: 36,
    baseDef: 26,
    baseSpd: 36,
    artIds: [
      "solar_bead",
      "halo_cut",
      "lamp_dust",
      "wick_flare"
    ],
    pactId: "lantern_vow",
    starter: false,
    realm: "wilds"
  },
  {
    id: "yao_shu",
    name: "\u7A91\u9F20",
    affinities: [
      "flame",
      "stone"
    ],
    baseHp: 35,
    baseAtk: 19,
    baseDef: 18,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "pebble_toss",
      "ash_veil",
      "kiln_burst"
    ],
    pactId: "kiln_heart",
    evolveTo: "tao_quan",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "tao_quan",
    name: "\u9676\u72AC",
    affinities: [
      "flame",
      "stone"
    ],
    baseHp: 54,
    baseAtk: 27,
    baseDef: 26,
    baseSpd: 20,
    artIds: [
      "kiln_burst",
      "ridge_guard",
      "cinder_claw",
      "ash_veil"
    ],
    pactId: "kiln_heart",
    evolveTo: "dan_zao",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "dan_zao",
    name: "\u4E39\u7076\u516C",
    affinities: [
      "flame",
      "stone"
    ],
    baseHp: 76,
    baseAtk: 36,
    baseDef: 34,
    baseSpd: 24,
    artIds: [
      "kiln_burst",
      "crag_fall",
      "cinder_claw",
      "ash_veil"
    ],
    pactId: "kiln_heart",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "ping_yu",
    name: "\u840D\u9C7C",
    affinities: [
      "tide",
      "wood"
    ],
    baseHp: 36,
    baseAtk: 17,
    baseDef: 17,
    baseSpd: 17,
    artIds: [
      "drip_fang",
      "peach_strike",
      "well_thread",
      "tide_lash"
    ],
    pactId: "lotus_drift",
    evolveTo: "he_hun",
    starter: false,
    realm: "woods"
  },
  {
    id: "he_hun",
    name: "\u8377\u9B42",
    affinities: [
      "tide",
      "wood"
    ],
    baseHp: 54,
    baseAtk: 25,
    baseDef: 24,
    baseSpd: 23,
    artIds: [
      "tide_lash",
      "ward_bark",
      "well_thread",
      "drip_fang"
    ],
    pactId: "lotus_drift",
    evolveTo: "lian_xin",
    starter: false,
    realm: "woods"
  },
  {
    id: "lian_xin",
    name: "\u83B2\u5FC3\u86DF",
    affinities: [
      "tide",
      "wood"
    ],
    baseHp: 78,
    baseAtk: 34,
    baseDef: 32,
    baseSpd: 28,
    artIds: [
      "tide_lash",
      "mask_slam",
      "well_thread",
      "drip_fang"
    ],
    pactId: "lotus_drift",
    starter: false,
    realm: "woods"
  },
  {
    id: "zhi_ren",
    name: "\u7EB8\u4EBA",
    affinities: [
      "shade",
      "frost"
    ],
    baseHp: 30,
    baseAtk: 20,
    baseDef: 12,
    baseSpd: 21,
    artIds: [
      "shade_nudge",
      "rime_needle",
      "ink_swipe",
      "wail_mark"
    ],
    pactId: "folded_night",
    evolveTo: "jian_ying",
    starter: false,
    realm: "woods"
  },
  {
    id: "jian_ying",
    name: "\u526A\u5F71",
    affinities: [
      "shade",
      "frost"
    ],
    baseHp: 46,
    baseAtk: 29,
    baseDef: 16,
    baseSpd: 29,
    artIds: [
      "wail_mark",
      "chill_dust",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "folded_night",
    evolveTo: "zang_shu",
    starter: false,
    realm: "woods"
  },
  {
    id: "zang_shu",
    name: "\u846C\u4E66\u9B3C",
    affinities: [
      "shade",
      "frost"
    ],
    baseHp: 66,
    baseAtk: 38,
    baseDef: 22,
    baseSpd: 34,
    artIds: [
      "wail_mark",
      "glacier_silk",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "folded_night",
    starter: false,
    realm: "woods"
  },
  {
    id: "tong_ling",
    name: "\u94DC\u94C3",
    affinities: [
      "light",
      "bolt"
    ],
    baseHp: 33,
    baseAtk: 19,
    baseDef: 15,
    baseSpd: 22,
    artIds: [
      "lamp_dust",
      "spark_cut",
      "halo_cut",
      "solar_bead"
    ],
    pactId: "bell_oath",
    evolveTo: "ming_duo",
    starter: false,
    realm: "wilds"
  },
  {
    id: "ming_duo",
    name: "\u9E23\u94CE",
    affinities: [
      "light",
      "bolt"
    ],
    baseHp: 50,
    baseAtk: 28,
    baseDef: 21,
    baseSpd: 29,
    artIds: [
      "halo_cut",
      "thunder_coil",
      "lamp_dust",
      "solar_bead"
    ],
    pactId: "bell_oath",
    evolveTo: "jing_zhong",
    starter: false,
    realm: "wilds"
  },
  {
    id: "jing_zhong",
    name: "\u666F\u949F",
    affinities: [
      "light",
      "bolt"
    ],
    baseHp: 74,
    baseAtk: 37,
    baseDef: 28,
    baseSpd: 33,
    artIds: [
      "solar_bead",
      "thunder_coil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "bell_oath",
    starter: false,
    realm: "wilds"
  },
  {
    id: "luo_yan_a",
    name: "\u843D\u96C1\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 32,
    baseAtk: 16,
    baseDef: 14,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    evolveTo: "luo_yan_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "luo_yan_b",
    name: "\u843D\u96C1\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 48,
    baseAtk: 24,
    baseDef: 20,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    evolveTo: "luo_yan_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "luo_yan_c",
    name: "\u843D\u96C1\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 66,
    baseAtk: 32,
    baseDef: 26,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "hearth_watch",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "qing_wu_a",
    name: "\u9752\u829C\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 33,
    baseAtk: 17,
    baseDef: 15,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "cistern_lurk",
    evolveTo: "qing_wu_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "qing_wu_b",
    name: "\u9752\u829C\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 49,
    baseAtk: 25,
    baseDef: 21,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "cistern_lurk",
    evolveTo: "qing_wu_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "qing_wu_c",
    name: "\u9752\u829C\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 67,
    baseAtk: 33,
    baseDef: 27,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "cistern_lurk",
    starter: false,
    realm: "wilds"
  },
  {
    id: "han_quan_a",
    name: "\u5BD2\u6CC9\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 34,
    baseAtk: 18,
    baseDef: 16,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "grove_ward",
    evolveTo: "han_quan_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "han_quan_b",
    name: "\u5BD2\u6CC9\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 50,
    baseAtk: 26,
    baseDef: 22,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "grove_ward",
    evolveTo: "han_quan_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "han_quan_c",
    name: "\u5BD2\u6CC9\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 68,
    baseAtk: 34,
    baseDef: 28,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "grove_ward",
    starter: false,
    realm: "woods"
  },
  {
    id: "chi_ya_a",
    name: "\u9F7F\u5D16\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 35,
    baseAtk: 19,
    baseDef: 17,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "bedrock",
    evolveTo: "chi_ya_b",
    starter: false,
    realm: "market"
  },
  {
    id: "chi_ya_b",
    name: "\u9F7F\u5D16\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 51,
    baseAtk: 27,
    baseDef: 23,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "bedrock",
    evolveTo: "chi_ya_c",
    starter: false,
    realm: "market"
  },
  {
    id: "chi_ya_c",
    name: "\u9F7F\u5D16\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 69,
    baseAtk: 35,
    baseDef: 29,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "bedrock",
    starter: false,
    realm: "market"
  },
  {
    id: "lei_mao_a",
    name: "\u96F7\u732B\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 36,
    baseAtk: 20,
    baseDef: 18,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "storm_silk",
    evolveTo: "lei_mao_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "lei_mao_b",
    name: "\u96F7\u732B\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 52,
    baseAtk: 28,
    baseDef: 24,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "storm_silk",
    evolveTo: "lei_mao_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "lei_mao_c",
    name: "\u96F7\u732B\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 70,
    baseAtk: 36,
    baseDef: 30,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "storm_silk",
    starter: false,
    realm: "marsh"
  },
  {
    id: "xue_hu_a",
    name: "\u96EA\u72D0\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 37,
    baseAtk: 21,
    baseDef: 19,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "winter_husk",
    evolveTo: "xue_hu_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "xue_hu_b",
    name: "\u96EA\u72D0\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 53,
    baseAtk: 29,
    baseDef: 25,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "winter_husk",
    evolveTo: "xue_hu_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "xue_hu_c",
    name: "\u96EA\u72D0\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 71,
    baseAtk: 37,
    baseDef: 31,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "winter_husk",
    starter: false,
    realm: "waste"
  },
  {
    id: "you_deng_a",
    name: "\u5E7D\u706F\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 38,
    baseAtk: 22,
    baseDef: 14,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "night_ledger",
    evolveTo: "you_deng_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "you_deng_b",
    name: "\u5E7D\u706F\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 54,
    baseAtk: 30,
    baseDef: 20,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "night_ledger",
    evolveTo: "you_deng_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "you_deng_c",
    name: "\u5E7D\u706F\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 72,
    baseAtk: 38,
    baseDef: 26,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "night_ledger",
    starter: false,
    realm: "foothill"
  },
  {
    id: "hao_que_a",
    name: "\u7693\u96C0\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 39,
    baseAtk: 23,
    baseDef: 15,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "lantern_vow",
    evolveTo: "hao_que_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "hao_que_b",
    name: "\u7693\u96C0\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 55,
    baseAtk: 31,
    baseDef: 21,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "lantern_vow",
    evolveTo: "hao_que_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "hao_que_c",
    name: "\u7693\u96C0\u541B",
    affinities: [
      "light"
    ],
    baseHp: 73,
    baseAtk: 39,
    baseDef: 27,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "lantern_vow",
    starter: false,
    realm: "shrine"
  },
  {
    id: "tao_ni_a",
    name: "\u9676\u6CE5\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 40,
    baseAtk: 16,
    baseDef: 16,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "kiln_heart",
    evolveTo: "tao_ni_b",
    starter: false,
    realm: "cavern"
  },
  {
    id: "tao_ni_b",
    name: "\u9676\u6CE5\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 56,
    baseAtk: 24,
    baseDef: 22,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "kiln_heart",
    evolveTo: "tao_ni_c",
    starter: false,
    realm: "cavern"
  },
  {
    id: "tao_ni_c",
    name: "\u9676\u6CE5\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 74,
    baseAtk: 32,
    baseDef: 28,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "kiln_heart",
    starter: false,
    realm: "cavern"
  },
  {
    id: "he_lan_a",
    name: "\u8377\u6F9C\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 41,
    baseAtk: 17,
    baseDef: 17,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "lotus_drift",
    evolveTo: "he_lan_b",
    starter: false,
    realm: "snow"
  },
  {
    id: "he_lan_b",
    name: "\u8377\u6F9C\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 57,
    baseAtk: 25,
    baseDef: 23,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "lotus_drift",
    evolveTo: "he_lan_c",
    starter: false,
    realm: "snow"
  },
  {
    id: "he_lan_c",
    name: "\u8377\u6F9C\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 75,
    baseAtk: 33,
    baseDef: 29,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "lotus_drift",
    starter: false,
    realm: "snow"
  },
  {
    id: "song_hun_a",
    name: "\u677E\u9B42\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 42,
    baseAtk: 18,
    baseDef: 18,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "folded_night",
    evolveTo: "song_hun_b",
    starter: false,
    realm: "tide"
  },
  {
    id: "song_hun_b",
    name: "\u677E\u9B42\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 58,
    baseAtk: 26,
    baseDef: 24,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "folded_night",
    evolveTo: "song_hun_c",
    starter: false,
    realm: "tide"
  },
  {
    id: "song_hun_c",
    name: "\u677E\u9B42\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 76,
    baseAtk: 34,
    baseDef: 30,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "folded_night",
    starter: false,
    realm: "tide"
  },
  {
    id: "jin_chan_a",
    name: "\u70EC\u8749\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 43,
    baseAtk: 19,
    baseDef: 19,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "bell_oath",
    evolveTo: "jin_chan_b",
    starter: false,
    realm: "void"
  },
  {
    id: "jin_chan_b",
    name: "\u70EC\u8749\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 59,
    baseAtk: 27,
    baseDef: 25,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "bell_oath",
    evolveTo: "jin_chan_c",
    starter: false,
    realm: "void"
  },
  {
    id: "jin_chan_c",
    name: "\u70EC\u8749\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 77,
    baseAtk: 35,
    baseDef: 31,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "bell_oath",
    starter: false,
    realm: "void"
  },
  {
    id: "shi_wen_a",
    name: "\u77F3\u7EB9\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 44,
    baseAtk: 20,
    baseDef: 14,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "ruin_echo",
    evolveTo: "shi_wen_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "shi_wen_b",
    name: "\u77F3\u7EB9\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 60,
    baseAtk: 28,
    baseDef: 20,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "ruin_echo",
    evolveTo: "shi_wen_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "shi_wen_c",
    name: "\u77F3\u7EB9\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 78,
    baseAtk: 36,
    baseDef: 26,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "ruin_echo",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "yu_si_a",
    name: "\u96E8\u4E1D\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 45,
    baseAtk: 21,
    baseDef: 15,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "wild_wind",
    evolveTo: "yu_si_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "yu_si_b",
    name: "\u96E8\u4E1D\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 61,
    baseAtk: 29,
    baseDef: 21,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "wild_wind",
    evolveTo: "yu_si_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "yu_si_c",
    name: "\u96E8\u4E1D\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 79,
    baseAtk: 37,
    baseDef: 27,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "wild_wind",
    starter: false,
    realm: "wilds"
  },
  {
    id: "feng_ling_a",
    name: "\u98CE\u94C3\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 46,
    baseAtk: 22,
    baseDef: 16,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "deep_shade",
    evolveTo: "feng_ling_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "feng_ling_b",
    name: "\u98CE\u94C3\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 62,
    baseAtk: 30,
    baseDef: 22,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "deep_shade",
    evolveTo: "feng_ling_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "feng_ling_c",
    name: "\u98CE\u94C3\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 80,
    baseAtk: 38,
    baseDef: 28,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "deep_shade",
    starter: false,
    realm: "woods"
  },
  {
    id: "bing_hua_a",
    name: "\u51B0\u82B1\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 47,
    baseAtk: 23,
    baseDef: 17,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "city_ward",
    evolveTo: "bing_hua_b",
    starter: false,
    realm: "market"
  },
  {
    id: "bing_hua_b",
    name: "\u51B0\u82B1\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 63,
    baseAtk: 31,
    baseDef: 23,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "city_ward",
    evolveTo: "bing_hua_c",
    starter: false,
    realm: "market"
  },
  {
    id: "bing_hua_c",
    name: "\u51B0\u82B1\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 81,
    baseAtk: 39,
    baseDef: 29,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "city_ward",
    starter: false,
    realm: "market"
  },
  {
    id: "mo_he_a",
    name: "\u58A8\u9E64\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 48,
    baseAtk: 16,
    baseDef: 18,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_1",
    evolveTo: "mo_he_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "mo_he_b",
    name: "\u58A8\u9E64\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 64,
    baseAtk: 24,
    baseDef: 24,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_1",
    evolveTo: "mo_he_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "mo_he_c",
    name: "\u58A8\u9E64\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 82,
    baseAtk: 32,
    baseDef: 30,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_1",
    starter: false,
    realm: "marsh"
  },
  {
    id: "ri_gui_a",
    name: "\u65E5\u6677\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 49,
    baseAtk: 17,
    baseDef: 19,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_2",
    evolveTo: "ri_gui_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "ri_gui_b",
    name: "\u65E5\u6677\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 65,
    baseAtk: 25,
    baseDef: 25,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_2",
    evolveTo: "ri_gui_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "ri_gui_c",
    name: "\u65E5\u6677\u541B",
    affinities: [
      "light"
    ],
    baseHp: 83,
    baseAtk: 33,
    baseDef: 31,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_2",
    starter: false,
    realm: "waste"
  },
  {
    id: "yao_yan_a",
    name: "\u7A91\u70DF\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 50,
    baseAtk: 18,
    baseDef: 14,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_3",
    evolveTo: "yao_yan_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "yao_yan_b",
    name: "\u7A91\u70DF\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 66,
    baseAtk: 26,
    baseDef: 20,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_3",
    evolveTo: "yao_yan_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "yao_yan_c",
    name: "\u7A91\u70DF\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 84,
    baseAtk: 34,
    baseDef: 26,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_3",
    starter: false,
    realm: "foothill"
  },
  {
    id: "zhu_lin_a",
    name: "\u7AF9\u9716\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 51,
    baseAtk: 19,
    baseDef: 15,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_4",
    evolveTo: "zhu_lin_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "zhu_lin_b",
    name: "\u7AF9\u9716\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 67,
    baseAtk: 27,
    baseDef: 21,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_4",
    evolveTo: "zhu_lin_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "zhu_lin_c",
    name: "\u7AF9\u9716\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 85,
    baseAtk: 35,
    baseDef: 27,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_4",
    starter: false,
    realm: "shrine"
  },
  {
    id: "jing_bo_a",
    name: "\u4E95\u6CE2\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 52,
    baseAtk: 20,
    baseDef: 16,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_5",
    evolveTo: "jing_bo_b",
    starter: false,
    realm: "cavern"
  },
  {
    id: "jing_bo_b",
    name: "\u4E95\u6CE2\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 68,
    baseAtk: 28,
    baseDef: 22,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_5",
    evolveTo: "jing_bo_c",
    starter: false,
    realm: "cavern"
  },
  {
    id: "jing_bo_c",
    name: "\u4E95\u6CE2\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 86,
    baseAtk: 36,
    baseDef: 28,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_5",
    starter: false,
    realm: "cavern"
  },
  {
    id: "ya_shi_a",
    name: "\u5D16\u77F3\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 53,
    baseAtk: 21,
    baseDef: 17,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_6",
    evolveTo: "ya_shi_b",
    starter: false,
    realm: "snow"
  },
  {
    id: "ya_shi_b",
    name: "\u5D16\u77F3\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 69,
    baseAtk: 29,
    baseDef: 23,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_6",
    evolveTo: "ya_shi_c",
    starter: false,
    realm: "snow"
  },
  {
    id: "ya_shi_c",
    name: "\u5D16\u77F3\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 87,
    baseAtk: 37,
    baseDef: 29,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_6",
    starter: false,
    realm: "snow"
  },
  {
    id: "shan_dian_a",
    name: "\u95EA\u94BF\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 54,
    baseAtk: 22,
    baseDef: 18,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_7",
    evolveTo: "shan_dian_b",
    starter: false,
    realm: "tide"
  },
  {
    id: "shan_dian_b",
    name: "\u95EA\u94BF\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 70,
    baseAtk: 30,
    baseDef: 24,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_7",
    evolveTo: "shan_dian_c",
    starter: false,
    realm: "tide"
  },
  {
    id: "shan_dian_c",
    name: "\u95EA\u94BF\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 88,
    baseAtk: 38,
    baseDef: 30,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_7",
    starter: false,
    realm: "tide"
  },
  {
    id: "shuang_lu_a",
    name: "\u971C\u9732\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 55,
    baseAtk: 23,
    baseDef: 19,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_8",
    evolveTo: "shuang_lu_b",
    starter: false,
    realm: "void"
  },
  {
    id: "shuang_lu_b",
    name: "\u971C\u9732\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 71,
    baseAtk: 31,
    baseDef: 25,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_8",
    evolveTo: "shuang_lu_c",
    starter: false,
    realm: "void"
  },
  {
    id: "shuang_lu_c",
    name: "\u971C\u9732\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 89,
    baseAtk: 39,
    baseDef: 31,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_8",
    starter: false,
    realm: "void"
  },
  {
    id: "gui_ying_a",
    name: "\u6842\u5F71\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 56,
    baseAtk: 16,
    baseDef: 14,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_9",
    evolveTo: "gui_ying_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "gui_ying_b",
    name: "\u6842\u5F71\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 72,
    baseAtk: 24,
    baseDef: 20,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_9",
    evolveTo: "gui_ying_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "gui_ying_c",
    name: "\u6842\u5F71\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 90,
    baseAtk: 32,
    baseDef: 26,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_9",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "xing_hui_a",
    name: "\u661F\u8F89\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 57,
    baseAtk: 17,
    baseDef: 15,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_10",
    evolveTo: "xing_hui_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "xing_hui_b",
    name: "\u661F\u8F89\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 73,
    baseAtk: 25,
    baseDef: 21,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_10",
    evolveTo: "xing_hui_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "xing_hui_c",
    name: "\u661F\u8F89\u541B",
    affinities: [
      "light"
    ],
    baseHp: 91,
    baseAtk: 33,
    baseDef: 27,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_10",
    starter: false,
    realm: "wilds"
  },
  {
    id: "lu_wei_a",
    name: "\u82A6\u82C7\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 58,
    baseAtk: 18,
    baseDef: 16,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_11",
    evolveTo: "lu_wei_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "lu_wei_b",
    name: "\u82A6\u82C7\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 74,
    baseAtk: 26,
    baseDef: 22,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_11",
    evolveTo: "lu_wei_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "lu_wei_c",
    name: "\u82A6\u82C7\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 92,
    baseAtk: 34,
    baseDef: 28,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_11",
    starter: false,
    realm: "woods"
  },
  {
    id: "tong_lu_a",
    name: "\u94DC\u7089\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 59,
    baseAtk: 19,
    baseDef: 17,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_12",
    evolveTo: "tong_lu_b",
    starter: false,
    realm: "market"
  },
  {
    id: "tong_lu_b",
    name: "\u94DC\u7089\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 75,
    baseAtk: 27,
    baseDef: 23,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_12",
    evolveTo: "tong_lu_c",
    starter: false,
    realm: "market"
  },
  {
    id: "tong_lu_c",
    name: "\u94DC\u7089\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 93,
    baseAtk: 35,
    baseDef: 29,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_12",
    starter: false,
    realm: "market"
  },
  {
    id: "wan_deng_a",
    name: "\u7897\u706F\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 60,
    baseAtk: 20,
    baseDef: 18,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_13",
    evolveTo: "wan_deng_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "wan_deng_b",
    name: "\u7897\u706F\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 76,
    baseAtk: 28,
    baseDef: 24,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_13",
    evolveTo: "wan_deng_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "wan_deng_c",
    name: "\u7897\u706F\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 94,
    baseAtk: 36,
    baseDef: 30,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_13",
    starter: false,
    realm: "marsh"
  },
  {
    id: "qiao_mu_a",
    name: "\u6865\u6728\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 61,
    baseAtk: 21,
    baseDef: 19,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_14",
    evolveTo: "qiao_mu_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "qiao_mu_b",
    name: "\u6865\u6728\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 77,
    baseAtk: 29,
    baseDef: 25,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_14",
    evolveTo: "qiao_mu_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "qiao_mu_c",
    name: "\u6865\u6728\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 95,
    baseAtk: 37,
    baseDef: 31,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_14",
    starter: false,
    realm: "waste"
  },
  {
    id: "yu_jian_a",
    name: "\u6E14\u9274\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 62,
    baseAtk: 22,
    baseDef: 14,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_15",
    evolveTo: "yu_jian_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "yu_jian_b",
    name: "\u6E14\u9274\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 78,
    baseAtk: 30,
    baseDef: 20,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_15",
    evolveTo: "yu_jian_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "yu_jian_c",
    name: "\u6E14\u9274\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 96,
    baseAtk: 38,
    baseDef: 26,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_15",
    starter: false,
    realm: "foothill"
  },
  {
    id: "bei_hun_a",
    name: "\u7891\u9B42\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 63,
    baseAtk: 23,
    baseDef: 15,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_16",
    evolveTo: "bei_hun_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "bei_hun_b",
    name: "\u7891\u9B42\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 79,
    baseAtk: 31,
    baseDef: 21,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_16",
    evolveTo: "bei_hun_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "bei_hun_c",
    name: "\u7891\u9B42\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 97,
    baseAtk: 39,
    baseDef: 27,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_16",
    starter: false,
    realm: "shrine"
  },
  {
    id: "jiao_lei_a",
    name: "\u89D2\u96F7\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 64,
    baseAtk: 16,
    baseDef: 16,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_17",
    evolveTo: "jiao_lei_b",
    starter: false,
    realm: "cavern"
  },
  {
    id: "jiao_lei_b",
    name: "\u89D2\u96F7\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 80,
    baseAtk: 24,
    baseDef: 22,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_17",
    evolveTo: "jiao_lei_c",
    starter: false,
    realm: "cavern"
  },
  {
    id: "jiao_lei_c",
    name: "\u89D2\u96F7\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 98,
    baseAtk: 32,
    baseDef: 28,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_17",
    starter: false,
    realm: "cavern"
  },
  {
    id: "bing_si_a",
    name: "\u51B0\u4E1D\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 65,
    baseAtk: 17,
    baseDef: 17,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_18",
    evolveTo: "bing_si_b",
    starter: false,
    realm: "snow"
  },
  {
    id: "bing_si_b",
    name: "\u51B0\u4E1D\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 81,
    baseAtk: 25,
    baseDef: 23,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_18",
    evolveTo: "bing_si_c",
    starter: false,
    realm: "snow"
  },
  {
    id: "bing_si_c",
    name: "\u51B0\u4E1D\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 99,
    baseAtk: 33,
    baseDef: 29,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_18",
    starter: false,
    realm: "snow"
  },
  {
    id: "ye_fan_a",
    name: "\u591C\u5E61\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 66,
    baseAtk: 18,
    baseDef: 18,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_19",
    evolveTo: "ye_fan_b",
    starter: false,
    realm: "tide"
  },
  {
    id: "ye_fan_b",
    name: "\u591C\u5E61\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 82,
    baseAtk: 26,
    baseDef: 24,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_19",
    evolveTo: "ye_fan_c",
    starter: false,
    realm: "tide"
  },
  {
    id: "ye_fan_c",
    name: "\u591C\u5E61\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 100,
    baseAtk: 34,
    baseDef: 30,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_19",
    starter: false,
    realm: "tide"
  },
  {
    id: "zhao_que_a",
    name: "\u7167\u9619\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 67,
    baseAtk: 19,
    baseDef: 19,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_20",
    evolveTo: "zhao_que_b",
    starter: false,
    realm: "void"
  },
  {
    id: "zhao_que_b",
    name: "\u7167\u9619\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 83,
    baseAtk: 27,
    baseDef: 25,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_20",
    evolveTo: "zhao_que_c",
    starter: false,
    realm: "void"
  },
  {
    id: "zhao_que_c",
    name: "\u7167\u9619\u541B",
    affinities: [
      "light"
    ],
    baseHp: 101,
    baseAtk: 35,
    baseDef: 31,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_20",
    starter: false,
    realm: "void"
  },
  {
    id: "yan_wa_a",
    name: "\u6A90\u74E6\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 68,
    baseAtk: 20,
    baseDef: 14,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_21",
    evolveTo: "yan_wa_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "yan_wa_b",
    name: "\u6A90\u74E6\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 84,
    baseAtk: 28,
    baseDef: 20,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_21",
    evolveTo: "yan_wa_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "yan_wa_c",
    name: "\u6A90\u74E6\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 102,
    baseAtk: 36,
    baseDef: 26,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_21",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "lian_zhou_a",
    name: "\u83B2\u821F\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 69,
    baseAtk: 21,
    baseDef: 15,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_22",
    evolveTo: "lian_zhou_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "lian_zhou_b",
    name: "\u83B2\u821F\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 85,
    baseAtk: 29,
    baseDef: 21,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_22",
    evolveTo: "lian_zhou_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "lian_zhou_c",
    name: "\u83B2\u821F\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 103,
    baseAtk: 37,
    baseDef: 27,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_22",
    starter: false,
    realm: "wilds"
  },
  {
    id: "sang_gui_a",
    name: "\u6851\u9B3C\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 70,
    baseAtk: 22,
    baseDef: 16,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_23",
    evolveTo: "sang_gui_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "sang_gui_b",
    name: "\u6851\u9B3C\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 86,
    baseAtk: 30,
    baseDef: 22,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_23",
    evolveTo: "sang_gui_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "sang_gui_c",
    name: "\u6851\u9B3C\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 104,
    baseAtk: 38,
    baseDef: 28,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_23",
    starter: false,
    realm: "woods"
  },
  {
    id: "huo_que_a",
    name: "\u706B\u9E4A\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 71,
    baseAtk: 23,
    baseDef: 17,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_24",
    evolveTo: "huo_que_b",
    starter: false,
    realm: "market"
  },
  {
    id: "huo_que_b",
    name: "\u706B\u9E4A\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 87,
    baseAtk: 31,
    baseDef: 23,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_24",
    evolveTo: "huo_que_c",
    starter: false,
    realm: "market"
  },
  {
    id: "huo_que_c",
    name: "\u706B\u9E4A\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 105,
    baseAtk: 39,
    baseDef: 29,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_24",
    starter: false,
    realm: "market"
  },
  {
    id: "ta_ling_a",
    name: "\u5854\u94C3\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 72,
    baseAtk: 16,
    baseDef: 18,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_25",
    evolveTo: "ta_ling_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "ta_ling_b",
    name: "\u5854\u94C3\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 88,
    baseAtk: 24,
    baseDef: 24,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_25",
    evolveTo: "ta_ling_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "ta_ling_c",
    name: "\u5854\u94C3\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 106,
    baseAtk: 32,
    baseDef: 30,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_25",
    starter: false,
    realm: "marsh"
  },
  {
    id: "xue_deng_a",
    name: "\u96EA\u706F\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 73,
    baseAtk: 17,
    baseDef: 19,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_26",
    evolveTo: "xue_deng_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "xue_deng_b",
    name: "\u96EA\u706F\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 89,
    baseAtk: 25,
    baseDef: 25,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_26",
    evolveTo: "xue_deng_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "xue_deng_c",
    name: "\u96EA\u706F\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 107,
    baseAtk: 33,
    baseDef: 31,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_26",
    starter: false,
    realm: "waste"
  },
  {
    id: "mo_yu_a",
    name: "\u58A8\u9C7C\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 74,
    baseAtk: 18,
    baseDef: 14,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_27",
    evolveTo: "mo_yu_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "mo_yu_b",
    name: "\u58A8\u9C7C\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 90,
    baseAtk: 26,
    baseDef: 20,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_27",
    evolveTo: "mo_yu_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "mo_yu_c",
    name: "\u58A8\u9C7C\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 108,
    baseAtk: 34,
    baseDef: 26,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_27",
    starter: false,
    realm: "foothill"
  },
  {
    id: "ri_hua_a",
    name: "\u65E5\u82B1\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 75,
    baseAtk: 19,
    baseDef: 15,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_28",
    evolveTo: "ri_hua_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "ri_hua_b",
    name: "\u65E5\u82B1\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 91,
    baseAtk: 27,
    baseDef: 21,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_28",
    evolveTo: "ri_hua_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "ri_hua_c",
    name: "\u65E5\u82B1\u541B",
    affinities: [
      "light"
    ],
    baseHp: 109,
    baseAtk: 35,
    baseDef: 27,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_28",
    starter: false,
    realm: "shrine"
  },
  {
    id: "sui_shi_a",
    name: "\u71E7\u77F3\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 76,
    baseAtk: 20,
    baseDef: 16,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_29",
    evolveTo: "sui_shi_b",
    starter: false,
    realm: "cavern"
  },
  {
    id: "sui_shi_b",
    name: "\u71E7\u77F3\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 92,
    baseAtk: 28,
    baseDef: 22,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_29",
    evolveTo: "sui_shi_c",
    starter: false,
    realm: "cavern"
  },
  {
    id: "sui_shi_c",
    name: "\u71E7\u77F3\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 110,
    baseAtk: 36,
    baseDef: 28,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_29",
    starter: false,
    realm: "cavern"
  },
  {
    id: "zhu_ying_a",
    name: "\u7AF9\u5F71\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 77,
    baseAtk: 21,
    baseDef: 17,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_30",
    evolveTo: "zhu_ying_b",
    starter: false,
    realm: "snow"
  },
  {
    id: "zhu_ying_b",
    name: "\u7AF9\u5F71\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 93,
    baseAtk: 29,
    baseDef: 23,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_30",
    evolveTo: "zhu_ying_c",
    starter: false,
    realm: "snow"
  },
  {
    id: "zhu_ying_c",
    name: "\u7AF9\u5F71\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 111,
    baseAtk: 37,
    baseDef: 29,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_30",
    starter: false,
    realm: "snow"
  },
  {
    id: "jing_shen_a",
    name: "\u4E95\u795E\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 78,
    baseAtk: 22,
    baseDef: 18,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_31",
    evolveTo: "jing_shen_b",
    starter: false,
    realm: "tide"
  },
  {
    id: "jing_shen_b",
    name: "\u4E95\u795E\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 94,
    baseAtk: 30,
    baseDef: 24,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_31",
    evolveTo: "jing_shen_c",
    starter: false,
    realm: "tide"
  },
  {
    id: "jing_shen_c",
    name: "\u4E95\u795E\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 112,
    baseAtk: 38,
    baseDef: 30,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_31",
    starter: false,
    realm: "tide"
  },
  {
    id: "ya_yun_a",
    name: "\u5D16\u4E91\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 79,
    baseAtk: 23,
    baseDef: 19,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_32",
    evolveTo: "ya_yun_b",
    starter: false,
    realm: "void"
  },
  {
    id: "ya_yun_b",
    name: "\u5D16\u4E91\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 95,
    baseAtk: 31,
    baseDef: 25,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_32",
    evolveTo: "ya_yun_c",
    starter: false,
    realm: "void"
  },
  {
    id: "ya_yun_c",
    name: "\u5D16\u4E91\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 113,
    baseAtk: 39,
    baseDef: 31,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_32",
    starter: false,
    realm: "void"
  },
  {
    id: "shuang_ya_a",
    name: "\u971C\u9E26\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 80,
    baseAtk: 16,
    baseDef: 14,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_33",
    evolveTo: "shuang_ya_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "shuang_ya_b",
    name: "\u971C\u9E26\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 96,
    baseAtk: 24,
    baseDef: 20,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_33",
    evolveTo: "shuang_ya_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "shuang_ya_c",
    name: "\u971C\u9E26\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 114,
    baseAtk: 32,
    baseDef: 26,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_33",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "gui_deng_a",
    name: "\u9B3C\u706F\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 81,
    baseAtk: 17,
    baseDef: 15,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_34",
    evolveTo: "gui_deng_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "gui_deng_b",
    name: "\u9B3C\u706F\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 97,
    baseAtk: 25,
    baseDef: 21,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_34",
    evolveTo: "gui_deng_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "gui_deng_c",
    name: "\u9B3C\u706F\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 115,
    baseAtk: 33,
    baseDef: 27,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_34",
    starter: false,
    realm: "wilds"
  },
  {
    id: "xing_shi_a",
    name: "\u661F\u77F3\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 82,
    baseAtk: 18,
    baseDef: 16,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_35",
    evolveTo: "xing_shi_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "xing_shi_b",
    name: "\u661F\u77F3\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 98,
    baseAtk: 26,
    baseDef: 22,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_35",
    evolveTo: "xing_shi_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "xing_shi_c",
    name: "\u661F\u77F3\u541B",
    affinities: [
      "light"
    ],
    baseHp: 116,
    baseAtk: 34,
    baseDef: 28,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_35",
    starter: false,
    realm: "woods"
  },
  {
    id: "lu_yan_a",
    name: "\u7089\u7130\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 83,
    baseAtk: 19,
    baseDef: 17,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_36",
    evolveTo: "lu_yan_b",
    starter: false,
    realm: "market"
  },
  {
    id: "lu_yan_b",
    name: "\u7089\u7130\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 99,
    baseAtk: 27,
    baseDef: 23,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_36",
    evolveTo: "lu_yan_c",
    starter: false,
    realm: "market"
  },
  {
    id: "lu_yan_c",
    name: "\u7089\u7130\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 117,
    baseAtk: 35,
    baseDef: 29,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_36",
    starter: false,
    realm: "market"
  },
  {
    id: "tong_que_a",
    name: "\u94DC\u96C0\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 84,
    baseAtk: 20,
    baseDef: 18,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_37",
    evolveTo: "tong_que_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "tong_que_b",
    name: "\u94DC\u96C0\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 100,
    baseAtk: 28,
    baseDef: 24,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_37",
    evolveTo: "tong_que_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "tong_que_c",
    name: "\u94DC\u96C0\u541B",
    affinities: [
      "light"
    ],
    baseHp: 118,
    baseAtk: 36,
    baseDef: 30,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_37",
    starter: false,
    realm: "marsh"
  },
  {
    id: "wei_she_a",
    name: "\u82C7\u86C7\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 85,
    baseAtk: 21,
    baseDef: 19,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_38",
    evolveTo: "wei_she_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "wei_she_b",
    name: "\u82C7\u86C7\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 101,
    baseAtk: 29,
    baseDef: 25,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_38",
    evolveTo: "wei_she_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "wei_she_c",
    name: "\u82C7\u86C7\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 119,
    baseAtk: 37,
    baseDef: 31,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_38",
    starter: false,
    realm: "waste"
  },
  {
    id: "bo_chen_a",
    name: "\u6CE2\u5C18\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 86,
    baseAtk: 22,
    baseDef: 14,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_39",
    evolveTo: "bo_chen_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "bo_chen_b",
    name: "\u6CE2\u5C18\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 102,
    baseAtk: 30,
    baseDef: 20,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_39",
    evolveTo: "bo_chen_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "bo_chen_c",
    name: "\u6CE2\u5C18\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 120,
    baseAtk: 38,
    baseDef: 26,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_39",
    starter: false,
    realm: "foothill"
  },
  {
    id: "shi_hu_a",
    name: "\u77F3\u864E\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 87,
    baseAtk: 23,
    baseDef: 15,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_40",
    evolveTo: "shi_hu_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "shi_hu_b",
    name: "\u77F3\u864E\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 103,
    baseAtk: 31,
    baseDef: 21,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_40",
    evolveTo: "shi_hu_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "shi_hu_c",
    name: "\u77F3\u864E\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 121,
    baseAtk: 39,
    baseDef: 27,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_40",
    starter: false,
    realm: "shrine"
  },
  {
    id: "lei_gu_a",
    name: "\u96F7\u9F13\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 88,
    baseAtk: 16,
    baseDef: 16,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_41",
    evolveTo: "lei_gu_b",
    starter: false,
    realm: "cavern"
  },
  {
    id: "lei_gu_b",
    name: "\u96F7\u9F13\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 104,
    baseAtk: 24,
    baseDef: 22,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_41",
    evolveTo: "lei_gu_c",
    starter: false,
    realm: "cavern"
  },
  {
    id: "lei_gu_c",
    name: "\u96F7\u9F13\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 122,
    baseAtk: 32,
    baseDef: 28,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_41",
    starter: false,
    realm: "cavern"
  },
  {
    id: "han_mei_a",
    name: "\u5BD2\u6885\u5E7C",
    affinities: [
      "frost"
    ],
    baseHp: 89,
    baseAtk: 17,
    baseDef: 17,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_42",
    evolveTo: "han_mei_b",
    starter: false,
    realm: "snow"
  },
  {
    id: "han_mei_b",
    name: "\u5BD2\u6885\u7CBE",
    affinities: [
      "frost"
    ],
    baseHp: 105,
    baseAtk: 25,
    baseDef: 23,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_42",
    evolveTo: "han_mei_c",
    starter: false,
    realm: "snow"
  },
  {
    id: "han_mei_c",
    name: "\u5BD2\u6885\u541B",
    affinities: [
      "frost"
    ],
    baseHp: 123,
    baseAtk: 33,
    baseDef: 29,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "rime_needle",
      "chill_dust"
    ],
    pactId: "catalog_pact_42",
    starter: false,
    realm: "snow"
  },
  {
    id: "you_lan_a",
    name: "\u5E7D\u5170\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 90,
    baseAtk: 18,
    baseDef: 18,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_43",
    evolveTo: "you_lan_b",
    starter: false,
    realm: "tide"
  },
  {
    id: "you_lan_b",
    name: "\u5E7D\u5170\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 106,
    baseAtk: 26,
    baseDef: 24,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_43",
    evolveTo: "you_lan_c",
    starter: false,
    realm: "tide"
  },
  {
    id: "you_lan_c",
    name: "\u5E7D\u5170\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 124,
    baseAtk: 34,
    baseDef: 30,
    baseSpd: 34,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_43",
    starter: false,
    realm: "tide"
  },
  {
    id: "hao_zhong_a",
    name: "\u7693\u949F\u5E7C",
    affinities: [
      "light"
    ],
    baseHp: 91,
    baseAtk: 19,
    baseDef: 19,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_44",
    evolveTo: "hao_zhong_b",
    starter: false,
    realm: "void"
  },
  {
    id: "hao_zhong_b",
    name: "\u7693\u949F\u7CBE",
    affinities: [
      "light"
    ],
    baseHp: 107,
    baseAtk: 27,
    baseDef: 25,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_44",
    evolveTo: "hao_zhong_c",
    starter: false,
    realm: "void"
  },
  {
    id: "hao_zhong_c",
    name: "\u7693\u949F\u541B",
    affinities: [
      "light"
    ],
    baseHp: 125,
    baseAtk: 35,
    baseDef: 31,
    baseSpd: 35,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "lamp_dust",
      "halo_cut"
    ],
    pactId: "catalog_pact_44",
    starter: false,
    realm: "void"
  },
  {
    id: "tao_wa_a",
    name: "\u9676\u74E6\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 92,
    baseAtk: 20,
    baseDef: 14,
    baseSpd: 14,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_45",
    evolveTo: "tao_wa_b",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "tao_wa_b",
    name: "\u9676\u74E6\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 108,
    baseAtk: 28,
    baseDef: 20,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_45",
    evolveTo: "tao_wa_c",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "tao_wa_c",
    name: "\u9676\u74E6\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 126,
    baseAtk: 36,
    baseDef: 26,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_45",
    starter: false,
    realm: "town_ruins"
  },
  {
    id: "he_ye_a",
    name: "\u8377\u53F6\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 93,
    baseAtk: 21,
    baseDef: 15,
    baseSpd: 15,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_46",
    evolveTo: "he_ye_b",
    starter: false,
    realm: "wilds"
  },
  {
    id: "he_ye_b",
    name: "\u8377\u53F6\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 109,
    baseAtk: 29,
    baseDef: 21,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_46",
    evolveTo: "he_ye_c",
    starter: false,
    realm: "wilds"
  },
  {
    id: "he_ye_c",
    name: "\u8377\u53F6\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 127,
    baseAtk: 37,
    baseDef: 27,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_46",
    starter: false,
    realm: "wilds"
  },
  {
    id: "song_ta_a",
    name: "\u677E\u5854\u5E7C",
    affinities: [
      "wood"
    ],
    baseHp: 94,
    baseAtk: 22,
    baseDef: 16,
    baseSpd: 16,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_47",
    evolveTo: "song_ta_b",
    starter: false,
    realm: "woods"
  },
  {
    id: "song_ta_b",
    name: "\u677E\u5854\u7CBE",
    affinities: [
      "wood"
    ],
    baseHp: 110,
    baseAtk: 30,
    baseDef: 22,
    baseSpd: 22,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_47",
    evolveTo: "song_ta_c",
    starter: false,
    realm: "woods"
  },
  {
    id: "song_ta_c",
    name: "\u677E\u5854\u541B",
    affinities: [
      "wood"
    ],
    baseHp: 128,
    baseAtk: 38,
    baseDef: 28,
    baseSpd: 28,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "peach_strike",
      "ward_bark"
    ],
    pactId: "catalog_pact_47",
    starter: false,
    realm: "woods"
  },
  {
    id: "jin_lu_a",
    name: "\u70EC\u7089\u5E7C",
    affinities: [
      "flame"
    ],
    baseHp: 95,
    baseAtk: 23,
    baseDef: 17,
    baseSpd: 17,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_48",
    evolveTo: "jin_lu_b",
    starter: false,
    realm: "market"
  },
  {
    id: "jin_lu_b",
    name: "\u70EC\u7089\u7CBE",
    affinities: [
      "flame"
    ],
    baseHp: 111,
    baseAtk: 31,
    baseDef: 23,
    baseSpd: 23,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_48",
    evolveTo: "jin_lu_c",
    starter: false,
    realm: "market"
  },
  {
    id: "jin_lu_c",
    name: "\u70EC\u7089\u541B",
    affinities: [
      "flame"
    ],
    baseHp: 129,
    baseAtk: 39,
    baseDef: 29,
    baseSpd: 29,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "kiln_burst",
      "hearth_spit"
    ],
    pactId: "catalog_pact_48",
    starter: false,
    realm: "market"
  },
  {
    id: "shi_deng_a",
    name: "\u77F3\u706F\u5E7C",
    affinities: [
      "stone"
    ],
    baseHp: 96,
    baseAtk: 16,
    baseDef: 18,
    baseSpd: 18,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_49",
    evolveTo: "shi_deng_b",
    starter: false,
    realm: "marsh"
  },
  {
    id: "shi_deng_b",
    name: "\u77F3\u706F\u7CBE",
    affinities: [
      "stone"
    ],
    baseHp: 112,
    baseAtk: 24,
    baseDef: 24,
    baseSpd: 24,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_49",
    evolveTo: "shi_deng_c",
    starter: false,
    realm: "marsh"
  },
  {
    id: "shi_deng_c",
    name: "\u77F3\u706F\u541B",
    affinities: [
      "stone"
    ],
    baseHp: 130,
    baseAtk: 32,
    baseDef: 30,
    baseSpd: 30,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "pebble_toss",
      "ridge_guard"
    ],
    pactId: "catalog_pact_49",
    starter: false,
    realm: "marsh"
  },
  {
    id: "yu_deng_a",
    name: "\u6E14\u706F\u5E7C",
    affinities: [
      "tide"
    ],
    baseHp: 97,
    baseAtk: 17,
    baseDef: 19,
    baseSpd: 19,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_50",
    evolveTo: "yu_deng_b",
    starter: false,
    realm: "waste"
  },
  {
    id: "yu_deng_b",
    name: "\u6E14\u706F\u7CBE",
    affinities: [
      "tide"
    ],
    baseHp: 113,
    baseAtk: 25,
    baseDef: 25,
    baseSpd: 25,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_50",
    evolveTo: "yu_deng_c",
    starter: false,
    realm: "waste"
  },
  {
    id: "yu_deng_c",
    name: "\u6E14\u706F\u541B",
    affinities: [
      "tide"
    ],
    baseHp: 131,
    baseAtk: 33,
    baseDef: 31,
    baseSpd: 31,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "well_thread",
      "drip_fang"
    ],
    pactId: "catalog_pact_50",
    starter: false,
    realm: "waste"
  },
  {
    id: "feng_duo_a",
    name: "\u98CE\u94CE\u5E7C",
    affinities: [
      "bolt"
    ],
    baseHp: 98,
    baseAtk: 18,
    baseDef: 14,
    baseSpd: 20,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_51",
    evolveTo: "feng_duo_b",
    starter: false,
    realm: "foothill"
  },
  {
    id: "feng_duo_b",
    name: "\u98CE\u94CE\u7CBE",
    affinities: [
      "bolt"
    ],
    baseHp: 114,
    baseAtk: 26,
    baseDef: 20,
    baseSpd: 26,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_51",
    evolveTo: "feng_duo_c",
    starter: false,
    realm: "foothill"
  },
  {
    id: "feng_duo_c",
    name: "\u98CE\u94CE\u541B",
    affinities: [
      "bolt"
    ],
    baseHp: 132,
    baseAtk: 34,
    baseDef: 26,
    baseSpd: 32,
    artIds: [
      "cinder_claw",
      "ash_veil",
      "spark_cut",
      "static_web"
    ],
    pactId: "catalog_pact_51",
    starter: false,
    realm: "foothill"
  },
  {
    id: "mie_zhu_a",
    name: "\u706D\u70DB\u5E7C",
    affinities: [
      "shade"
    ],
    baseHp: 99,
    baseAtk: 19,
    baseDef: 15,
    baseSpd: 21,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_52",
    evolveTo: "mie_zhu_b",
    starter: false,
    realm: "shrine"
  },
  {
    id: "mie_zhu_b",
    name: "\u706D\u70DB\u7CBE",
    affinities: [
      "shade"
    ],
    baseHp: 115,
    baseAtk: 27,
    baseDef: 21,
    baseSpd: 27,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_52",
    evolveTo: "mie_zhu_c",
    starter: false,
    realm: "shrine"
  },
  {
    id: "mie_zhu_c",
    name: "\u706D\u70DB\u541B",
    affinities: [
      "shade"
    ],
    baseHp: 133,
    baseAtk: 35,
    baseDef: 27,
    baseSpd: 33,
    artIds: [
      "ash_veil",
      "cinder_claw",
      "ink_swipe",
      "shade_nudge"
    ],
    pactId: "catalog_pact_52",
    starter: false,
    realm: "shrine"
  }
];

// ../core/src/tables/type-chart.json
var type_chart_default = {
  flame: { flame: 1, tide: 0.5, stone: 0.5, wood: 2, bolt: 1, frost: 2, shade: 1, light: 1 },
  tide: { flame: 2, tide: 1, stone: 2, wood: 0.5, bolt: 0.5, frost: 1, shade: 1, light: 1 },
  stone: { flame: 2, tide: 0.5, stone: 1, wood: 0.5, bolt: 2, frost: 1, shade: 1, light: 1 },
  wood: { flame: 0.5, tide: 2, stone: 2, wood: 1, bolt: 1, frost: 0.5, shade: 1, light: 1 },
  bolt: { flame: 1, tide: 2, stone: 0.5, wood: 1, bolt: 1, frost: 1, shade: 2, light: 0.5 },
  frost: { flame: 0.5, tide: 1, stone: 1, wood: 2, bolt: 1, frost: 1, shade: 1, light: 2 },
  shade: { flame: 1, tide: 1, stone: 1, wood: 1, bolt: 0.5, frost: 1, shade: 1, light: 2 },
  light: { flame: 1, tide: 1, stone: 1, wood: 1, bolt: 2, frost: 0.5, shade: 2, light: 1 }
};

// ../core/src/tables/load-tables.ts
function loadTables() {
  return {
    spirits: spirits_default,
    arts: arts_default,
    pacts: pacts_default,
    boons: boons_default,
    realms: realms_default,
    typeChart: type_chart_default
  };
}

// ../core/src/tables/eggs.json
var eggs_default = {
  fan: ["zao_li", "jing_zhu", "tao_geng", "luan_shi", "dian_zhu", "shuang_ming", "mo_mao", "deng_e", "yao_shu", "ping_yu", "zhi_ren", "tong_ling"],
  shang: ["dan_li", "quan_ji", "nuo_mian", "zhang_yan", "pi_li", "bing_can", "ye_ti", "jin_hui", "tao_quan", "he_hun", "jian_ying", "ming_duo"],
  te: ["huo_de_li", "he_bo_cong", "she_mu", "zhen_yue", "lei_ying", "xuan_dong", "wu_mian", "yao_lun"],
  epic: ["dan_zao", "lian_xin", "zang_shu", "jing_zhong"]
};

// ../core/src/meta/eggs.ts
var POOLS = eggs_default;
var MACHINE_ENTRIES = ["fan", "shang", "te", "epic"].flatMap(
  (tier) => POOLS[tier].map((spiritId) => ({ spiritId, tier }))
);

// ../core/src/ui/layout.ts
var AFFINITY_CN = {
  flame: "\u708E",
  tide: "\u6F6E",
  stone: "\u5CA9",
  wood: "\u6728",
  bolt: "\u9706",
  frost: "\u971C",
  shade: "\u5F71",
  light: "\u5149"
};

// ../core/src/assets/manifest.ts
var FIRST_PORTRAITS = /* @__PURE__ */ new Set([
  "zao_li",
  "dan_li",
  "jing_zhu",
  "quan_ji",
  "tao_geng",
  "nuo_mian",
  "mo_mao",
  "deng_e",
  "yao_shu"
]);
var SECOND_PORTRAITS = /* @__PURE__ */ new Set([
  "huo_de_li",
  "he_bo_cong",
  "she_mu",
  "luan_shi",
  "dian_zhu",
  "ye_ti",
  "tao_quan",
  "zhi_ren",
  "tong_ling"
]);
var THIRD_PORTRAITS = /* @__PURE__ */ new Set([
  "zhang_yan",
  "pi_li",
  "lei_ying",
  "shuang_ming",
  "bing_can",
  "jin_hui",
  "ping_yu",
  "he_hun",
  "ming_duo"
]);
var PORTRAIT_IDS = /* @__PURE__ */ new Set([
  ...Array.from(FIRST_PORTRAITS),
  ...Array.from(SECOND_PORTRAITS),
  ...Array.from(THIRD_PORTRAITS)
]);

// ../core/src/ui/copy.ts
var AFFINITY_BY_CN = {
  \u708E: "flame",
  \u6F6E: "tide",
  \u5CA9: "stone",
  \u6728: "wood",
  \u9706: "bolt",
  \u971C: "frost",
  \u5F71: "shade",
  \u5149: "light"
};
function resolveAffinity(nameOrId) {
  if (nameOrId in AFFINITY_CN) {
    return nameOrId;
  }
  return AFFINITY_BY_CN[nameOrId] ?? null;
}
function formatAffinityRule(namesOrIds) {
  const ids = namesOrIds.map(resolveAffinity).filter((id) => id !== null);
  if (ids.length === 0) {
    return "\u514B\u5236 \u2014";
  }
  const chart = loadTables().typeChart;
  const strong = [];
  const weak = [];
  for (const id of ids) {
    for (const defender of Object.keys(chart[id])) {
      const mod = chart[id][defender];
      const label = AFFINITY_CN[defender];
      if (mod >= 2 && !strong.includes(label)) {
        strong.push(label);
      }
      if (mod > 0 && mod < 1 && !weak.includes(label)) {
        weak.push(label);
      }
    }
  }
  const parts = [];
  if (strong.length > 0) {
    parts.push(`\u514B${strong.join("\u3001")}`);
  }
  if (weak.length > 0) {
    parts.push(`\u6015${weak.join("\u3001")}`);
  }
  return parts.join("\uFF0C") || "\u65E0\u660E\u663E\u514B\u5236";
}

// ../core/src/ui/theme.ts
var THEME = {
  /** 宣纸底 */
  paper: [242, 236, 222],
  /** 面板 */
  panel: [250, 246, 236],
  /** 浓墨正文 */
  ink: [38, 34, 30],
  /** 朱砂，一级行动；配浅色字 */
  accent: [168, 44, 34],
  /** 描边 */
  edge: [110, 102, 90],
  /** 战场底 */
  field: [214, 218, 204],
  fieldDeep: [190, 196, 180],
  /** 次级按钮底 */
  slip: [230, 222, 204],
  /** 淡墨次要字 */
  muted: [88, 82, 74],
  /** 赭金：钱与金类图标 */
  gold: [150, 112, 40],
  /** 克制：松烟绿。对宣纸、面板、签条底都 ≥4.5:1，可以直接画箭头和字。 */
  advantage: [40, 96, 60],
  /** 受制：赭朱，比一级行动的朱砂更暗更褐，不会和主按钮抢眼。 */
  resist: [150, 60, 36],
  hpBack: [222, 214, 196],
  hpHigh: [86, 124, 92],
  hpMid: [150, 106, 36],
  hpLow: [140, 32, 26]
};

// ../core/src/ui/item-icon.ts
var FILL = {
  potion: [88, 168, 92],
  candy: [220, 96, 112],
  gold: THEME.gold,
  egg: [232, 212, 164],
  charm: [168, 132, 212],
  atk: [196, 72, 48],
  def: [140, 108, 72],
  spd: [196, 164, 48],
  hp: [88, 196, 92],
  exp: [96, 148, 196],
  catch: [196, 96, 64],
  map: [72, 140, 108],
  lure: [168, 112, 176],
  "seal-fan": [168, 140, 96],
  "seal-shang": [176, 120, 64],
  "seal-te": [196, 72, 56],
  "seal-qi": [88, 156, 128],
  "seal-jie": [148, 116, 196]
};

// src/tokens.ts
function rgb(value) {
  return [value[0] ?? 0, value[1] ?? 0, value[2] ?? 0];
}
var COLOR = Object.freeze({
  /** 页面底色 */
  paper: rgb(THEME.paper),
  /** 面板/卡片底色 */
  panel: rgb(THEME.panel),
  /** 正文墨色 */
  ink: rgb(THEME.ink),
  /** 唯一一级行动色 */
  accent: rgb(THEME.accent),
  /** 描边 */
  edge: rgb(THEME.edge),
  /** 次要文字 */
  muted: rgb(THEME.muted),
  /** 战场绿 */
  field: rgb(THEME.field),
  /** 次要按钮底 */
  slip: rgb(THEME.slip),
  /** 克制：松烟绿。对宣纸/面板/签条都 ≥4.5:1，箭头和字可以直接画。 */
  advantage: rgb(THEME.advantage),
  /** 受制：赭朱，比一级行动的朱砂更暗更褐，不和主按钮抢眼。 */
  resist: rgb(THEME.resist)
});
var TYPE = Object.freeze({
  caption: 28,
  body: 32,
  title: 40,
  display: 76,
  lineHeightRatio: 1.35
});
var SPACE = Object.freeze({
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40
});
var RADIUS = Object.freeze({
  control: 6,
  panel: 6
});
var MOTION = Object.freeze({
  fast: 120,
  normal: 240,
  /** 减少动效下的硬上限，规格第 6 节。 */
  reducedMaxMs: 150
});
var SCROLL_FX = Object.freeze({
  /** 横移全长（秒）。负责人给的带是 0.45–0.6。 */
  seconds: 0.52,
  /** 接缝那道墨边的浓度（0-255）。 */
  seamAlpha: 120,
  /** 墨边宽度（设计像素），只是一条窄带，不是全屏 shader。 */
  seamWidth: 28
});
var ART_FX = Object.freeze({
  /** 墨线飞行全长（秒）。 */
  castSeconds: 0.3,
  /** 墨线粗细（设计像素）。 */
  dashWidth: 26,
  /** 落点溅墨直径（设计像素）。 */
  landSize: 96
});
var INK_FX = Object.freeze({
  /** 整页洗墨转场全长（秒）。负责人试玩反馈 0.6 秒“一闪就过”，改为 1.4 秒：落墨洇开 + 慢慢洗掉。 */
  washSeconds: 1.4,
  /** 最浓时的墨色不透明度。 */
  washAlpha: 0.94,
  /** 受击溅墨全长（秒），比闪白稍长，真机构建里 0.55 秒截不到帧。 */
  splashSeconds: 0.8,
  /** 溅墨最浓时的不透明度。 */
  splashAlpha: 0.88,
  /** 按钮点击墨点边长。比受击溅墨小一圈，不盖住整颗按钮。 */
  dotSize: 56,
  /** 点击墨点全长（秒）。落在手感规格 0.15–0.45。 */
  dotSeconds: 0.32,
  /** 点击墨点最浓时的不透明度，比受击溅墨淡。 */
  dotAlpha: 0.55,
  /** 掉血后血条空出来的那段墨痕全长（秒）。 */
  trailSeconds: 0.36,
  /** 墨痕最浓时的不透明度，比受击溅墨淡。 */
  trailAlpha: 0.5,
  /** 同时活着的溅墨节点上限（受击、起手、按钮墨点共用）。 */
  maxLive: 3
});
function inkToneForAffinity(affinity) {
  if (affinity === "flame") {
    return COLOR.accent;
  }
  if (affinity === "tide") {
    return COLOR.muted;
  }
  return COLOR.ink;
}
var HP_COLOR = Object.freeze({
  track: rgb(THEME.hpBack),
  ally: rgb(THEME.hpHigh),
  foe: [176, 84, 60],
  low: rgb(THEME.hpLow)
});
function channel(value) {
  return Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0");
}
function toHex(color) {
  return `#${channel(color[0])}${channel(color[1])}${channel(color[2])}`;
}
function toRgba(color, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${Math.round(color[0])},${Math.round(color[1])},${Math.round(color[2])},${a})`;
}

// src/nav-back.ts
var NAV_BACK_PREFIX = "nav.back.";
var BACK_TARGETS = Object.freeze({
  mode: "title",
  settings: "title",
  "codex-list": "title",
  "codex-entry": "codex-list",
  eggs: "title",
  achievements: "title",
  stats: "title",
  slots: "title",
  glossary: "title"
});
function backActionFor(routeId) {
  const target = BACK_TARGETS[routeId];
  return target ? { id: `${NAV_BACK_PREFIX}${target}`, label: "\u8FD4\u56DE" } : null;
}
var BUTTON_H = 88;
function backButtonLayout(frame) {
  const width = Math.min(frame.content.width * 0.5, 420);
  return {
    x: 0,
    y: -frame.content.height / 2 + SPACE.lg + BUTTON_H / 2,
    width,
    height: BUTTON_H
  };
}

// src/diagnostics.ts
var DIAGNOSTICS_SCREEN_ID = "diagnostics";
function buildDiagnosticsModel(input) {
  const { viewport: vp } = input;
  return buildScreenModel({
    screenId: DIAGNOSTICS_SCREEN_ID,
    state: "normal",
    accessibleName: "AppShell diagnostics",
    lines: [
      `orientation: ${vp.orientation}`,
      `design: ${vp.design.width}x${vp.design.height}`,
      `device: ${vp.device.width}x${vp.device.height}`,
      `safe: t${vp.safe.top} b${vp.safe.bottom} l${vp.safe.left} r${vp.safe.right}`,
      `content: ${vp.content.width}x${vp.content.height}`,
      `renderer: ${input.renderer}`,
      `global legacy fallback: ${input.globalLegacyFallback ? "on" : "off"}`
    ]
  });
}

// src/matchup.ts
var MATCH_MARK = Object.freeze({
  advantage: "\u2191",
  resist: "\u2193",
  neutral: ""
});
function matchColor(match) {
  if (match === "advantage") {
    return COLOR.advantage;
  }
  if (match === "resist") {
    return COLOR.resist;
  }
  return COLOR.muted;
}
function matchupOfMod(mod) {
  if (mod >= 2) {
    return "advantage";
  }
  if (mod > 0 && mod < 1) {
    return "resist";
  }
  return "neutral";
}
function hasMark(match) {
  return match === "advantage" || match === "resist";
}

// src/gesture.ts
var LONG_PRESS_MS = 400;
function pressKind(heldMs) {
  return heldMs >= LONG_PRESS_MS ? "hold" : "tap";
}

// src/a11y.ts
var MIN_HIT_SIZE = 44;
var CONTRAST_BODY = 4.5;
var CONTRAST_LARGE = 3;
function channelLuminance(value) {
  const c = Math.max(0, Math.min(255, value)) / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function relativeLuminance(color) {
  const r = channelLuminance(color[0]);
  const g = channelLuminance(color[1]);
  const b = channelLuminance(color[2]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}
function thresholdFor(role) {
  return role === "large" ? CONTRAST_LARGE : CONTRAST_BODY;
}
function assertContrast(fg, bg, role = "body") {
  const ratio = contrastRatio(fg, bg);
  const min = thresholdFor(role);
  if (ratio < min) {
    throw new Error(
      `contrast ${ratio.toFixed(2)} is below the ${role} minimum ${min} for ${fg.join(",")} on ${bg.join(",")}`
    );
  }
  return ratio;
}
function hitAreaOk(box4) {
  return box4.width >= MIN_HIT_SIZE && box4.height >= MIN_HIT_SIZE;
}
function assertHitArea(box4, label) {
  if (!hitAreaOk(box4)) {
    throw new Error(
      `hit area ${box4.width}x${box4.height} for ${label} is below ${MIN_HIT_SIZE}x${MIN_HIT_SIZE}`
    );
  }
}
function fitsScaledText(input) {
  if (input.lines <= 0) {
    throw new Error("lines must be positive");
  }
  const needed = input.fontSize * TYPE.lineHeightRatio * input.scale * input.lines;
  return needed <= input.box.height + 1e-3;
}
function motionDurationMs(durationMs, reduceMotion) {
  if (!(durationMs >= 0)) {
    throw new Error(`duration must be >= 0, got ${durationMs}`);
  }
  if (!reduceMotion) {
    return durationMs;
  }
  return Math.min(durationMs, MOTION.reducedMaxMs);
}

// src/states.ts
var STATE_IDS = ["normal", "loading", "empty", "error", "locked"];
var STATE_SET = new Set(STATE_IDS);
var LOADING_DISABLED_REASON = "\u6B63\u5728\u8F7D\u5165";
function buildStateModel(input) {
  if (!STATE_SET.has(input.state)) {
    throw new Error(`unknown state: ${String(input.state)}`);
  }
  if (!input.accessibleName) {
    throw new Error(`screen ${input.screenId} must have an accessibleName`);
  }
  if (input.state === "empty" && !input.emptyHint) {
    throw new Error(`screen ${input.screenId} in empty must provide an emptyHint`);
  }
  const lines = input.state === "empty" ? [input.emptyHint, ...input.lines ?? []] : input.lines;
  const primaryAction = input.state === "loading" && input.primaryAction ? { ...input.primaryAction, enabled: false, disabledReason: LOADING_DISABLED_REASON } : input.primaryAction;
  const secondaryActions = input.state === "loading" ? (input.secondaryActions ?? []).map((action) => ({
    ...action,
    enabled: false,
    disabledReason: LOADING_DISABLED_REASON
  })) : input.secondaryActions;
  return buildScreenModel({
    screenId: input.screenId,
    state: input.state,
    accessibleName: input.accessibleName,
    primaryAction: primaryAction ?? null,
    secondaryActions,
    reason: input.reason,
    lines
  });
}

// src/text-fit.ts
function charUnits(text) {
  let units = 0;
  for (const char of text) {
    units += /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(char) ? 1 : 0.55;
  }
  return units;
}
function estimateTextLines(text, width, fontSize) {
  if (!text) {
    return 0;
  }
  return Math.max(1, Math.ceil(charUnits(text) * fontSize / Math.max(1, width)));
}
function splitSubcopy(lines) {
  if (lines.length === 0) {
    return [];
  }
  if (lines.length === 1) {
    return [lines[0]];
  }
  return [lines[0], lines.slice(1).join(" \u2022 ")];
}

// src/responsive.ts
function buildResponsiveFrame(viewport) {
  const columns = viewport.orientation === "landscape" ? 2 : 1;
  const gutter = SPACE.lg;
  const content = Object.freeze({
    x: viewport.safe.left,
    y: viewport.safe.bottom,
    width: viewport.content.width,
    height: viewport.content.height
  });
  const columnWidth = (content.width - gutter * (columns - 1)) / columns;
  return Object.freeze({
    mode: viewport.orientation,
    content,
    columns,
    columnWidth,
    gutter
  });
}
function truncationFor(input) {
  if (!(input.maxChars > 0)) {
    throw new Error(`maxChars must be positive, got ${input.maxChars}`);
  }
  const chars = Array.from(input.text);
  if (chars.length <= input.maxChars) {
    return { strategy: "none", text: input.text };
  }
  if (input.wrap) {
    return { strategy: "wrap", text: input.text };
  }
  return { strategy: "ellipsis", text: `${chars.slice(0, input.maxChars - 1).join("")}\u2026` };
}

// src/screens/title.ts
var TITLE_ACTIONS = Object.freeze({
  startRun: "title.start-run",
  openSettings: "title.open-settings",
  openCodex: "title.open-codex",
  openEggs: "title.open-eggs",
  openAchievements: "title.open-achievements",
  openStats: "title.open-stats",
  openSlots: "title.open-slots",
  openGlossary: "title.open-glossary"
});
var SECONDARY = Object.freeze([
  { id: TITLE_ACTIONS.openSettings, label: "\u8BBE\u7F6E" },
  { id: TITLE_ACTIONS.openCodex, label: "\u5951\u5F55" },
  { id: TITLE_ACTIONS.openEggs, label: "\u5375\u623F" },
  { id: TITLE_ACTIONS.openAchievements, label: "\u6210\u5C31" },
  { id: TITLE_ACTIONS.openStats, label: "\u7EDF\u8BA1" },
  { id: TITLE_ACTIONS.openSlots, label: "\u5B58\u6863" },
  { id: TITLE_ACTIONS.openGlossary, label: "\u540D\u8BCD" }
]);
function entry(id, label, locked) {
  const reason = locked?.[id];
  if (reason) {
    return { id, label, enabled: false, disabledReason: reason };
  }
  return { id, label };
}
function buildTitleModel(input) {
  return buildStateModel({
    screenId: "title",
    state: input.state,
    accessibleName: input.title,
    reason: input.reason,
    emptyHint: input.emptyHint,
    primaryAction: entry(
      TITLE_ACTIONS.startRun,
      input.primaryLabel ?? "\u65B0\u7684\u65C5\u9014",
      input.lockedEntries
    ),
    secondaryActions: SECONDARY.map((item) => entry(item.id, item.label, input.lockedEntries)),
    lines: [input.subtitle, input.hint]
  });
}

// src/screens/mode.ts
var MODE_ACTION_PREFIX = "mode.select.";
function toAction(entry2) {
  if (entry2.locked && !entry2.lockedReason) {
    throw new Error(`mode ${entry2.id} is locked without a reason`);
  }
  const id = `${MODE_ACTION_PREFIX}${entry2.id}`;
  if (entry2.lockedReason) {
    return { id, label: entry2.label, enabled: false, disabledReason: entry2.lockedReason };
  }
  return { id, label: entry2.label };
}
function buildModeModel(input) {
  if (input.modes.length === 0) {
    throw new Error("mode screen requires at least one entry in modes");
  }
  const [first, ...rest] = input.modes;
  return buildStateModel({
    screenId: "mode",
    state: input.state,
    accessibleName: "\u9009\u6A21\u5F0F",
    reason: input.reason,
    emptyHint: input.emptyHint,
    primaryAction: toAction(first),
    secondaryActions: rest.map(toAction),
    lines: input.hint ? [input.hint] : []
  });
}

// src/screens/lobby.ts
var LOBBY_ACTIONS = Object.freeze({
  saveSettings: "settings.save",
  toggleSetting: "settings.toggle",
  openCodexEntry: "codex-list.open-entry",
  pageCodex: "codex-list.page",
  backToList: "codex-entry.back",
  hatchEgg: "eggs.hatch",
  redeemVoucher: "eggs.redeem",
  useMachine: "eggs.machine",
  claimAchievement: "achievements.claim",
  pageAchievements: "achievements.page",
  refreshStats: "stats.refresh",
  loadSlot: "slots.load",
  openTerm: "glossary.open-term",
  pageGlossary: "glossary.page"
});
function progressLine(done, total) {
  return `\u8FDB\u5EA6 ${done} / ${total}`;
}
function pageSlice(rows, page, pageSize) {
  const size = Math.max(1, pageSize);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const safe = Math.min(Math.max(0, page), pages - 1);
  return {
    slice: rows.slice(safe * size, safe * size + size),
    page: safe,
    pages,
    size
  };
}
function pagerRows(prefix, page, pages) {
  if (pages <= 1) {
    return [];
  }
  return [
    {
      id: `${prefix}.prev`,
      label: "\u4E0A\u4E00\u9875",
      ...page <= 0 ? { enabled: false, disabledReason: "\u5DF2\u7ECF\u662F\u7B2C\u4E00\u9875" } : {}
    },
    {
      id: `${prefix}.next`,
      label: "\u4E0B\u4E00\u9875",
      ...page + 1 >= pages ? { enabled: false, disabledReason: "\u5DF2\u7ECF\u662F\u6700\u540E\u4E00\u9875" } : {}
    }
  ];
}
var SETTINGS_TAB_NAMES = {
  general: "\u901A\u7528",
  display: "\u663E\u793A",
  audio: "\u58F0\u97F3",
  play: "\u73A9\u6CD5",
  controls: "\u64CD\u4F5C"
};
function settingsTabName(tab) {
  return SETTINGS_TAB_NAMES[tab] ?? tab;
}
function onOff(on) {
  return on ? "\u5F00" : "\u5173";
}
function settingsOptionRows(tab, values) {
  const general = values.general ?? {};
  const display = values.display ?? {};
  const audio = values.audio ?? {};
  const play = values.play ?? {};
  const controls = values.controls ?? {};
  if (tab === "general") {
    return [
      {
        id: "settings.toggle.skipSeenDialog",
        label: `\u8DF3\u8FC7\u5DF2\u89C1 ${onOff(Boolean(general.skipSeenDialog))}`,
        enabled: false,
        disabledReason: "\u73B0\u5728\u8DF3\u4E0D\u5230"
      }
    ];
  }
  if (tab === "display") {
    return [
      { id: "settings.toggle.showGold", label: `\u91D1\u94B1 ${onOff(display.showGold !== false)}` },
      { id: "settings.toggle.showDamage", label: `\u4F24\u5BB3\u6570\u5B57 ${onOff(display.showDamage !== false)}` },
      { id: "settings.toggle.reduceMotion", label: `\u5C11\u52A8\u6548 ${onOff(display.reduceMotion === true)}` }
    ];
  }
  if (tab === "audio") {
    return [
      {
        id: "settings.toggle.music",
        label: `\u97F3 ${audio.music ?? 1}`,
        enabled: false,
        disabledReason: "\u73B0\u5728\u6CA1\u6709\u97F3"
      },
      {
        id: "settings.toggle.sfx",
        label: `\u6548 ${audio.sfx ?? 1}`,
        enabled: false,
        disabledReason: "\u73B0\u5728\u6CA1\u6709\u97F3"
      }
    ];
  }
  if (tab === "play") {
    return [{ id: "settings.toggle.battleSpeed", label: `\u500D\u901F ${play.battleSpeed ?? 1}` }];
  }
  if (tab === "controls") {
    return [
      {
        id: "settings.toggle.layout",
        label: controls.layout === "keys" ? "\u5E03\u5C40 \u952E\u4F4D" : "\u5E03\u5C40 \u89E6\u63A7",
        enabled: false,
        disabledReason: "\u53EA\u7528\u89E6\u63A7"
      }
    ];
  }
  return [];
}
function buildSettingsModel(input) {
  const tab = input.tab && input.view.tabs.includes(input.tab) ? input.tab : "general";
  const tabs = input.view.tabs.map((name) => ({
    id: `settings.tab.${name}`,
    label: settingsTabName(String(name)),
    // 当前分组是"选中"而不是"坏了"：照常可点，描一道朱砂细边。
    ...name === tab ? { selected: true } : {}
  }));
  const options = settingsOptionRows(tab, input.view.values);
  return buildStateModel({
    screenId: "settings",
    state: input.state,
    accessibleName: "\u8BBE\u7F6E",
    reason: input.reason,
    emptyHint: input.state === "empty" ? "\u6CA1\u6709\u53EF\u8C03\u6574\u7684\u9879\u76EE" : void 0,
    primaryAction: { id: LOBBY_ACTIONS.saveSettings, label: "\u4FDD\u5B58" },
    secondaryActions: [...tabs, ...options],
    lines: [`${settingsTabName(tab)} ${options.length} \u9879`]
  });
}
function buildCodexListModel(input) {
  const paged = pageSlice(input.view.rows, input.page ?? 0, input.pageSize ?? input.view.rows.length);
  const openable = paged.slice.find((row) => row.status !== "unknown");
  return buildStateModel({
    screenId: "codex-list",
    state: input.state,
    accessibleName: "\u5951\u5F55",
    reason: input.reason,
    emptyHint: input.state === "empty" ? "\u8FD8\u6CA1\u6709\u6536\u5951" : void 0,
    primaryAction: openable ? { id: `${LOBBY_ACTIONS.openCodexEntry}.${openable.id}`, label: "\u67E5\u770B\u8BE6\u60C5" } : {
      id: LOBBY_ACTIONS.openCodexEntry,
      label: "\u67E5\u770B\u8BE6\u60C5",
      enabled: false,
      disabledReason: "\u8FD8\u6CA1\u6709\u89C1\u8FC7\u7684\u7CBE\u602A"
    },
    secondaryActions: [
      ...paged.slice.map((row, index) => ({
        id: `${LOBBY_ACTIONS.openCodexEntry}.${row.id}`,
        label: row.status === "unknown" ? `\uFF1F\uFF1F\uFF1F \u7B2C${paged.page * paged.size + index + 1}\u53F7` : row.name,
        ...row.status === "unknown" ? { enabled: false, disabledReason: "\u5C1A\u672A\u89C1\u8FC7\u8FD9\u53EA\u7CBE\u602A" } : {}
      })),
      ...pagerRows(LOBBY_ACTIONS.pageCodex, paged.page, paged.pages)
    ],
    lines: [
      progressLine(input.view.caught, input.view.total),
      `\u5DF2\u89C1 ${input.view.seen} / ${input.view.total}`,
      `\u7B2C ${paged.page + 1} / ${paged.pages} \u9875`
    ]
  });
}
function buildCodexEntryModel(input) {
  const locked = input.view.status === "unknown";
  return buildStateModel({
    screenId: "codex-entry",
    state: input.state,
    accessibleName: `\u5951\u5F55\u8BE6\u60C5 ${input.view.name}`,
    reason: input.reason ?? (locked ? input.view.lockedReason ?? void 0 : void 0),
    emptyHint: input.state === "empty" ? "\u8FD9\u4E00\u9875\u8FD8\u6CA1\u6709\u5185\u5BB9" : void 0,
    primaryAction: { id: LOBBY_ACTIONS.backToList, label: "\u8FD4\u56DE\u5217\u8868" },
    lines: locked ? ["\u672A\u77E5\u6761\u76EE", "\u6536\u5951\u540E\u663E\u793A\u5C5E\u6027\u4E0E\u8715\u53D8\u7EBF"] : [
      `\u540D ${input.view.name}`,
      `\u5C5E ${input.view.affinities.join("\u3001")}`,
      input.view.evolveTo ? "\u53EF\u8715\u53D8" : "\u65E0\u8715\u53D8"
    ]
  });
}
var VOUCHER_CN = {
  fan: "\u51E1",
  shang: "\u4E0A",
  te: "\u7279",
  jin: "\u91D1"
};
var EGG_MACHINES = [
  { kind: "lineage", label: "\u79CD\u65CF\u673A" },
  { kind: "eggArt", label: "\u5375\u672F\u673A" },
  { kind: "form", label: "\u5F02\u76F8\u673A" }
];
function buildEggsModel(input) {
  const voucherTotal = Object.values(input.view.vouchers).reduce((sum, n) => sum + n, 0);
  const ready = input.view.slots.some((slot) => slot.steps <= 0);
  const redeemRows = Object.entries(input.view.vouchers).filter(([, count]) => (count ?? 0) > 0).map(([tier, count]) => ({
    id: `${LOBBY_ACTIONS.redeemVoucher}.${tier}`,
    label: `\u5151${VOUCHER_CN[tier] ?? tier}\u5238 ${count}`
  }));
  const fan = input.view.vouchers.fan ?? 0;
  const machineRows = EGG_MACHINES.map((machine) => ({
    id: `${LOBBY_ACTIONS.useMachine}.${machine.kind}`,
    label: machine.label,
    ...fan > 0 ? {} : { enabled: false, disabledReason: "\u6CA1\u6709\u51E1\u5238" }
  }));
  return buildStateModel({
    screenId: "eggs",
    state: input.state,
    accessibleName: "\u5375\u623F",
    reason: input.reason,
    emptyHint: input.state === "empty" ? `\u5375\u69FD\u662F\u7A7A\u7684\u3002\u5B75\u5238 ${voucherTotal} \u5F20\uFF0C\u53EF\u5148\u5151\u4E00\u9897\u5375\u3002` : void 0,
    primaryAction: {
      id: LOBBY_ACTIONS.hatchEgg,
      label: "\u5B75\u5316",
      ...input.view.isEmpty ? { enabled: false, disabledReason: "\u5375\u69FD\u91CC\u6CA1\u6709\u5375" } : ready ? {} : { enabled: false, disabledReason: "\u8FD8\u6CA1\u6709\u5B75\u597D\u7684\u5375" }
    },
    secondaryActions: [
      ...input.view.slots.map((slot) => ({
        id: `${LOBBY_ACTIONS.hatchEgg}.${slot.id}`,
        label: slot.steps <= 0 ? `${slot.tier}\u5375 \u53EF\u5B75` : `${slot.tier}\u5375 \u8FD8\u8981 ${slot.steps} \u6B65`,
        ...slot.steps > 0 ? { enabled: false, disabledReason: `\u8FD8\u8981\u8D70 ${slot.steps} \u6B65` } : {}
      })),
      ...redeemRows,
      ...machineRows
    ],
    lines: [`\u5375\u69FD ${input.view.slots.length}`, `\u5B75\u5238 ${voucherTotal}`]
  });
}
function buildAchievementsModel(input) {
  const paged = pageSlice(input.view.rows, input.page ?? 0, input.pageSize ?? input.view.rows.length);
  const selected = input.view.rows.find((row) => row.id === input.selectedId);
  const selectedLine = selected ? selected.earned ? `${selected.name}\u3002\u5DF2\u7ECF\u8BB0\u4E0B\u3002` : `${selected.name}\u3002\u5C1A\u672A\u8FBE\u6210\u3002` : null;
  return buildStateModel({
    screenId: "achievements",
    state: input.state,
    accessibleName: "\u6210\u5C31",
    reason: input.reason ?? selectedLine ?? void 0,
    emptyHint: input.state === "empty" ? "\u901A\u5173\u4E0E\u6536\u5951\u540E\u4F1A\u51FA\u73B0" : void 0,
    primaryAction: {
      id: LOBBY_ACTIONS.claimAchievement,
      label: "\u9886\u53D6",
      enabled: false,
      disabledReason: "\u8FBE\u6210\u540E\u4F1A\u81EA\u52A8\u51FA\u73B0\u5728\u8FD9\u91CC"
    },
    secondaryActions: [
      ...paged.slice.map((row) => ({
        id: `${LOBBY_ACTIONS.claimAchievement}.${row.id}`,
        label: row.name,
        ...row.id === input.selectedId ? (
          // 正在看的这一行是选中，不是禁用；下面的 reason 已经写着进度。
          { selected: true }
        ) : row.earned ? {} : { enabled: false, disabledReason: row.hidden ? "\u9690\u85CF\u6210\u5C31" : "\u5C1A\u672A\u8FBE\u6210" }
      })),
      ...pagerRows(LOBBY_ACTIONS.pageAchievements, paged.page, paged.pages)
    ],
    lines: [
      progressLine(input.view.earned, input.view.total),
      `\u7B2C ${paged.page + 1} / ${paged.pages} \u9875`
    ]
  });
}
function buildStatsModel(input) {
  return buildStateModel({
    screenId: "stats",
    state: input.state,
    accessibleName: "\u7EDF\u8BA1",
    reason: input.reason,
    emptyHint: input.state === "empty" ? "\u8FD8\u6CA1\u6709\u65C5\u9014\u8BB0\u5F55\uFF0C\u5F00\u5C40\u540E\u8FD9\u91CC\u4F1A\u6709\u6570\u5B57\u3002" : void 0,
    primaryAction: {
      id: LOBBY_ACTIONS.refreshStats,
      label: "\u5237\u65B0",
      enabled: false,
      disabledReason: "\u4EC5\u5C55\u793A"
    },
    // 数字作为面板里的行展示（不可点），而不是标题下的一串小字。
    secondaryActions: [
      { id: "stats.row.seen", label: `\u89C1 ${input.view.seen}` },
      { id: "stats.row.caught", label: `\u6536 ${input.view.caught}` },
      { id: "stats.row.ribbons", label: `\u7F0E ${input.view.ribbons}` },
      { id: "stats.row.daily", label: `\u4ECA\u65E5\u6700\u9AD8\u6CE2 ${input.view.bestDaily}` }
    ].map((row) => ({ ...row, enabled: false, disabledReason: "\u4EC5\u5C55\u793A" })),
    lines: [input.view.hasHistory ? "\u6709\u5386\u53F2\u8BB0\u5F55" : "\u65E0\u5386\u53F2\u8BB0\u5F55"]
  });
}
function buildSlotsModel(input) {
  const actions = input.view.slots.map((slot) => {
    const name = slot.slot === 0 ? "\u69FD1 \u5F53\u524D\u65C5\u9014" : `\u69FD${slot.slot + 1}`;
    if (slot.corrupt) {
      return {
        id: `${LOBBY_ACTIONS.loadSlot}.${slot.slot}`,
        label: `\u69FD${slot.slot + 1} \u5B58\u6863\u635F\u574F`,
        enabled: false,
        disabledReason: "\u8FD9\u4E2A\u69FD\u7684\u5B58\u6863\u8BFB\u4E0D\u51FA\u6765\uFF0C\u5DF2\u5FFD\u7565"
      };
    }
    return {
      id: `${LOBBY_ACTIONS.loadSlot}.${slot.slot}`,
      label: slot.occupied ? `${name} \u6CE2${slot.wave}` : `${name} \u7A7A`,
      ...slot.occupied ? {} : { enabled: false, disabledReason: "\u8FD9\u4E2A\u69FD\u8FD8\u6CA1\u6709\u5B58\u6863" }
    };
  });
  const [first, ...rest] = actions;
  return buildStateModel({
    screenId: "slots",
    state: input.state,
    accessibleName: "\u5B58\u6863",
    reason: input.reason,
    emptyHint: input.state === "empty" ? "\u4E94\u4E2A\u69FD\u90FD\u662F\u7A7A\u7684\uFF0C\u5F00\u5C40\u540E\u4F1A\u81EA\u52A8\u5B58\u6863\u3002" : void 0,
    primaryAction: first,
    secondaryActions: rest,
    lines: [
      `\u5360\u7528 ${input.view.slots.filter((s) => s.occupied).length} / ${input.view.slots.length}`,
      "\u6BCF\u8FC7\u4E00\u6CE2\u81EA\u52A8\u5B58\u5230\u69FD1",
      "\u5F00\u65B0\u5C40\u4F1A\u8986\u76D6\u69FD1",
      "\u6218\u4E2D\u9000\u51FA\u5219\u91CD\u6253\u8FD9\u4E00\u6CE2"
    ]
  });
}
function buildGlossaryModel(input) {
  const paged = pageSlice(input.view.terms, input.page ?? 0, input.pageSize ?? input.view.terms.length);
  const selected = input.view.terms.find((term) => term.term === input.selectedTerm);
  return buildStateModel({
    screenId: "glossary",
    state: input.state,
    accessibleName: "\u540D\u8BCD",
    reason: input.reason ?? selected?.explain,
    emptyHint: input.state === "empty" ? "\u540D\u8BCD\u8868\u662F\u7A7A\u7684" : void 0,
    primaryAction: {
      id: LOBBY_ACTIONS.openTerm,
      label: "\u67E5\u770B",
      ...selected ? { enabled: false, disabledReason: "\u8BF4\u660E\u5728\u4E0A\u65B9" } : { enabled: false, disabledReason: "\u5148\u70B9\u4E00\u6761\u540D\u8BCD" }
    },
    secondaryActions: [
      ...paged.slice.map((term) => ({
        id: `${LOBBY_ACTIONS.openTerm}.${term.term}`,
        label: term.term,
        ...term.term === input.selectedTerm ? { selected: true } : {}
      })),
      ...pagerRows(LOBBY_ACTIONS.pageGlossary, paged.page, paged.pages)
    ],
    lines: [`\u5171 ${input.view.terms.length} \u6761`, `\u7B2C ${paged.page + 1} / ${paged.pages} \u9875`]
  });
}

// src/screens/starter.ts
var STARTER_ACTIONS = Object.freeze({
  confirm: "starter.confirm",
  back: "starter.back",
  pick: "starter.pick",
  retryArt: "starter.retry-art"
});
function buildStarterModel(input) {
  if (input.view.candidates.length === 0) {
    throw new Error("starter screen requires at least one candidate");
  }
  const selected = input.view.candidates.find((c) => c.id === input.selectedId) ?? null;
  const relic = input.view.relics.find((r) => r.id === input.view.chosenRelicId) ?? null;
  const confirmBlock = input.art === "loading" ? "\u7ACB\u7ED8\u8FD8\u5728\u8F7D\u5165" : input.art === "error" ? "\u7ACB\u7ED8\u8F7D\u5165\u5931\u8D25\uFF0C\u5148\u91CD\u8BD5" : !selected ? "\u5148\u70B9\u9009\u4E00\u53EA\u521D\u59CB\u7CBE\u602A" : selected.lockedReason ? selected.lockedReason : null;
  const cards = input.view.candidates.map((candidate) => ({
    id: `${STARTER_ACTIONS.pick}.${candidate.id}`,
    label: `${candidate.name} \u8D39${candidate.cost}`,
    ...candidate.lockedReason ? { enabled: false, disabledReason: candidate.lockedReason } : {}
  }));
  const extras = [
    ...cards,
    ...input.art === "error" ? [{ id: STARTER_ACTIONS.retryArt, label: "\u91CD\u8BD5\u8F7D\u5165\u7ACB\u7ED8" }] : [],
    { id: STARTER_ACTIONS.back, label: "\u8FD4\u56DE" }
  ];
  const lines = [
    selected ? `\u9009\u4E2D ${selected.name}` : "\u672A\u9009\u4E2D",
    selected ? `\u8D39\u7528 ${selected.cost}` : "\u8D39\u7528 \u2014",
    selected ? `\u5C5E ${selected.affinities.join("\u3001")}\uFF0C${formatAffinityRule(selected.affinities)}` : "\u5C5E \u2014",
    relic ? `\u5951\u5370 ${relic.name}` : "\u5951\u5370 \u2014"
  ];
  return Object.freeze({
    ...buildStateModel({
      screenId: "starter",
      state: input.state,
      accessibleName: "\u62E9\u4E00\u5951\u7075",
      reason: input.reason,
      emptyHint: input.state === "empty" ? "\u6CA1\u6709\u53EF\u9009\u7684\u521D\u59CB\u7CBE\u602A" : void 0,
      primaryAction: {
        id: STARTER_ACTIONS.confirm,
        label: "\u5165\u4E16\u5386\u52AB",
        ...confirmBlock ? { enabled: false, disabledReason: confirmBlock } : {}
      },
      secondaryActions: extras,
      lines
    }),
    selectedId: selected?.id ?? null
  });
}

// src/screens/battle.ts
var BATTLE_ACTIONS = Object.freeze({
  art: "battle.art",
  party: "battle.party",
  bag: "battle.bag",
  flee: "battle.flee"
});
var COMMAND_ORDER = ["art", "party", "bag", "flee"];
function plateStatus(plate) {
  return plate.down ? "\u5012\u4E0B" : plate.ailment ?? "\u5E38\u6001";
}
function plateModel(plate) {
  return Object.freeze({
    spiritId: plate.id,
    name: plate.name,
    level: plate.level,
    hp: plate.hp,
    maxHp: plate.maxHp,
    status: plateStatus(plate),
    affinity: plate.affinities.join("\xB7"),
    match: plate.match
  });
}
function plateLine(prefix, plate) {
  const aff = plate.affinities.length > 0 ? ` ${plate.affinities.join("\xB7")}` : "";
  return `${prefix} ${plate.name}${aff} Lv ${plate.level} ${plate.hp}/${plate.maxHp} ${plateStatus(plate)}`;
}
function buildBattleModel(input) {
  const byId = new Map(input.view.commands.map((command2) => [command2.id, command2]));
  const actions = COMMAND_ORDER.map((id) => {
    const command2 = byId.get(id);
    const label = command2?.label ?? id;
    const locked = command2?.lockedReason ?? null;
    return {
      id: BATTLE_ACTIONS[id],
      label,
      ...locked ? { enabled: false, disabledReason: locked } : {}
    };
  });
  const [primary, ...rest] = actions;
  return Object.freeze({
    ...buildStateModel({
      screenId: "battle",
      state: input.state,
      accessibleName: "\u6218\u6597",
      reason: input.reason,
      emptyHint: input.state === "empty" ? "\u73B0\u5728\u6CA1\u6709\u6218\u6597\uFF0C\u56DE\u5927\u5385\u5F00\u4E00\u5C40" : void 0,
      primaryAction: primary,
      secondaryActions: rest,
      lines: [
        `\u7B2C ${input.view.wave} \u6CE2`,
        input.showGold === false ? "" : `\u91D1 ${input.view.gold}`,
        plateLine("\u654C", input.view.foe),
        plateLine("\u6211", input.view.ally),
        `\u961F\u4F0D ${input.view.partySize}`,
        input.view.log
      ].filter((line) => line.length > 0)
    }),
    items: input.view.items,
    plates: Object.freeze({
      foe: plateModel(input.view.foe),
      ally: plateModel(input.view.ally)
    })
  });
}

// src/screens/overlays.ts
var OVERLAY_ACTIONS = Object.freeze({
  artsPick: "arts.pick",
  switchPick: "switch.pick",
  partyInspect: "party.inspect",
  bagUse: "bag.use",
  targetPick: "target.pick",
  catchThrow: "catch.throw",
  catchSkip: "catch.skip",
  cancel: "overlay.cancel"
});
var SPECS = Object.freeze({
  arts: {
    screenId: "arts",
    accessibleName: "\u672F",
    pickAction: OVERLAY_ACTIONS.artsPick,
    primaryLabel: "\u51FA\u672F",
    emptyHint: "\u6CA1\u6709\u53EF\u7528\u7684\u672F\uFF0C\u5148\u8FD4\u56DE\u6362\u4E2A\u547D\u4EE4",
    select: (v) => v.arts
  },
  switch: {
    screenId: "switch",
    accessibleName: "\u6362\u4F4D",
    pickAction: OVERLAY_ACTIONS.switchPick,
    primaryLabel: "\u6362\u4E0A",
    emptyHint: "\u6CA1\u6709\u53EF\u6362\u7684\u4F19\u4F34",
    select: (v) => v.switchTargets
  },
  party: {
    screenId: "party",
    accessibleName: "\u961F\u4F0D",
    pickAction: OVERLAY_ACTIONS.partyInspect,
    primaryLabel: "\u67E5\u770B",
    emptyHint: "\u961F\u4F0D\u91CC\u8FD8\u6CA1\u6709\u4F19\u4F34",
    select: (v) => v.party
  },
  bag: {
    screenId: "bag",
    accessibleName: "\u56CA",
    pickAction: OVERLAY_ACTIONS.bagUse,
    primaryLabel: "\u4F7F\u7528",
    emptyHint: "\u56CA\u662F\u7A7A\u7684",
    select: (v) => v.bag
  },
  target: {
    screenId: "target",
    accessibleName: "\u9009\u76EE\u6807",
    pickAction: OVERLAY_ACTIONS.targetPick,
    primaryLabel: "\u786E\u5B9A\u76EE\u6807",
    emptyHint: "\u6CA1\u6709\u5408\u6CD5\u76EE\u6807",
    select: (v) => v.targets
  },
  catch: {
    screenId: "catch",
    accessibleName: "\u9547\u7269",
    pickAction: OVERLAY_ACTIONS.catchThrow,
    primaryLabel: "\u6295\u51FA",
    emptyHint: "\u6CA1\u6709\u53EF\u7528\u7684\u9547\u7269",
    select: (v) => v.seals
  }
});
function focusText(art) {
  return art.focusLeft === null ? `${art.focus}` : `${art.focusLeft}/${art.focus}`;
}
function buildArtDetailSheet(item) {
  const art = item.art;
  if (!art) {
    return null;
  }
  const power = `\u5A01\u529B ${art.power}`;
  const focus = `\u7075\u529B ${focusText(art)}`;
  const affinity = `\u7075\u6027 ${art.affinity}`;
  return Object.freeze({
    id: art.id,
    title: art.name,
    affinity,
    power,
    focus,
    effects: art.effects,
    lines: Object.freeze([affinity, power, focus, art.effects])
  });
}
function confirmVerb(kind, name) {
  if (kind === "arts") {
    return `\u4F7F\u51FA${name}`;
  }
  if (kind === "catch") {
    return `\u6295\u51FA${name}`;
  }
  if (kind === "target") {
    return `\u6253${name}`;
  }
  if (kind === "switch") {
    return `\u6362\u4E0A${name}`;
  }
  if (kind === "bag") {
    return `\u4F7F\u7528${name}`;
  }
  if (kind === "party") {
    return `\u6362\u4E0A${name}`;
  }
  return name;
}
function preferOverlayId(items) {
  const open = items.filter((item) => !item.lockedReason);
  const strong = open.find((item) => item.detail.includes("\u514B\u5236"));
  return (strong ?? open[0])?.id ?? null;
}
function buildOverlayModel(input) {
  const spec = SPECS[input.kind];
  if (!spec) {
    throw new Error(`unknown overlay kind: ${String(input.kind)}`);
  }
  const items = spec.select(input.view);
  const selected = items.find((item) => item.id === input.selectedId) ?? null;
  const rows = items.map((item) => ({
    id: `${spec.pickAction}.${item.id}`,
    // 术签只写术名：名字 + 克制/受制 + 伤N + 灵力挤在一格，负责人试玩时读不出来。
    // 相性改成颜色记号（action.mark），细节留给长按详情页。
    label: spec.screenId === "arts" || !item.detail ? item.label : `${item.label} ${item.detail}`,
    ...item.match ? { mark: item.match } : {},
    ...item.lockedReason ? { enabled: false, disabledReason: item.lockedReason } : {}
  }));
  const block = items.length === 0 ? "\u73B0\u5728\u6CA1\u6709\u53EF\u9009\u9879" : !selected ? "\u5148\u9009\u4E00\u9879" : selected.lockedReason ? selected.lockedReason : null;
  const confirmLabel = selected && !selected.lockedReason ? confirmVerb(input.kind, selected.label) : spec.primaryLabel;
  return buildStateModel({
    screenId: spec.screenId,
    state: input.state,
    accessibleName: spec.accessibleName,
    reason: input.reason,
    emptyHint: input.state === "empty" ? spec.emptyHint : void 0,
    primaryAction: {
      id: `${spec.pickAction}.confirm`,
      label: confirmLabel,
      ...block ? { enabled: false, disabledReason: block } : {}
    },
    // 取消永远可用：即使列表为空也能退出弹层。收契页另有「放过」，战后不收也能继续赶路。
    secondaryActions: [
      ...rows,
      ...spec.screenId === "catch" ? [{ id: OVERLAY_ACTIONS.catchSkip, label: "\u653E\u8FC7" }] : [],
      { id: OVERLAY_ACTIONS.cancel, label: "\u8FD4\u56DE" }
    ],
    lines: [`\u5171 ${items.length} \u9879`, selected ? `\u9009\u4E2D ${selected.label}` : "\u672A\u9009\u4E2D"]
  });
}

// src/screens/chart.ts
function modText(mod) {
  if (mod >= 2) {
    return "2";
  }
  if (mod > 0 && mod < 1) {
    return "\xBD";
  }
  return "\xB7";
}
function buildTypeChartModel(view) {
  const labels = Array.from(view.labels);
  const rows = labels.map((attacker, row) => ({
    label: attacker,
    cells: labels.map((defender, column) => {
      const mod = view.cells[row]?.[column] ?? 1;
      return {
        attacker,
        defender,
        mod,
        match: matchupOfMod(mod),
        text: modText(mod)
      };
    })
  }));
  return Object.freeze({
    title: "\u7075\u6027\u76F8\u514B",
    hint: "\u7AD6\u770B\u653B\u51FB\u65B9\uFF0C\u6A2A\u770B\u9632\u5B88\u65B9\u30022 \u662F\u514B\u5236\uFF0C\xBD \u662F\u53D7\u5236\uFF0C\xB7 \u662F\u5E73\u5E38\u3002",
    labels: Object.freeze(labels),
    rows: Object.freeze(rows),
    legend: Object.freeze([
      { match: "advantage", text: "2 \u514B\u5236" },
      { match: "resist", text: "\xBD \u53D7\u5236" },
      { match: "neutral", text: "\xB7 \u5E73\u5E38" }
    ])
  });
}
function chartMod(model, attacker, defender) {
  const row = model.rows.find((entry2) => entry2.label === attacker);
  const cell = row?.cells.find((entry2) => entry2.defender === defender);
  return cell ? cell.mod : null;
}

// src/screens/progress.ts
var PROGRESS_ACTIONS = Object.freeze({
  summaryContinue: "summary.continue",
  summaryPick: "summary.pick",
  shopBuy: "shop.buy",
  shopReroll: "shop.reroll",
  shopLeave: "shop.leave",
  omenPick: "omen.pick",
  omenSkip: "omen.skip",
  mapEnter: "map.enter",
  mapRest: "map.rest"
});
var SPECS2 = Object.freeze({
  summary: {
    accessibleName: "\u7ED3\u7B97",
    continueAction: PROGRESS_ACTIONS.summaryContinue,
    continueLabel: "\u7EE7\u7EED",
    rowAction: PROGRESS_ACTIONS.summaryPick,
    emptyHint: "\u8FD9\u4E00\u8F6E\u6CA1\u6709\u53D8\u5316\uFF0C\u53EF\u4EE5\u76F4\u63A5\u7EE7\u7EED",
    select: (v) => v.offers
  },
  shop: {
    accessibleName: "\u8D27\u644A",
    continueAction: PROGRESS_ACTIONS.shopLeave,
    continueLabel: "\u79BB\u5F00\u8D27\u644A",
    rowAction: PROGRESS_ACTIONS.shopBuy,
    emptyHint: "\u644A\u5B50\u4E0A\u7A7A\u4E86\uFF0C\u79BB\u5F00\u7EE7\u7EED\u8D76\u8DEF",
    select: (v) => v.shop
  },
  omen: {
    accessibleName: "\u673A\u7F18",
    continueAction: PROGRESS_ACTIONS.omenSkip,
    continueLabel: "\u4E0D\u7406\u5B83",
    rowAction: PROGRESS_ACTIONS.omenPick,
    emptyHint: "\u8FD9\u91CC\u6CA1\u6709\u673A\u7F18\uFF0C\u7EE7\u7EED\u8D76\u8DEF",
    select: (v) => v.omens
  },
  map: {
    accessibleName: "\u5883\u57DF\u56FE",
    continueAction: PROGRESS_ACTIONS.mapRest,
    continueLabel: "\u539F\u5730\u6B47\u811A",
    rowAction: PROGRESS_ACTIONS.mapEnter,
    emptyHint: "\u6CA1\u6709\u80FD\u8D70\u7684\u53BB\u5904\uFF0C\u5148\u539F\u5730\u6B47\u811A",
    select: (v) => v.nodes
  }
});
function rerollAction(view) {
  if (view.rerollCost <= 0) {
    return null;
  }
  const short = view.rerollCost - view.gold;
  return {
    id: PROGRESS_ACTIONS.shopReroll,
    label: `\u518D\u62E9 ${view.rerollCost} \u94B1`,
    ...short > 0 ? { enabled: false, disabledReason: `\u8FD8\u5DEE ${short} \u94B1` } : {}
  };
}
function buildProgressModel(input) {
  const spec = SPECS2[input.kind];
  if (!spec) {
    throw new Error(`unknown progress kind: ${String(input.kind)}`);
  }
  const rows = spec.select(input.view);
  const rowActions = spec.rowAction ? rows.map((row) => ({
    id: `${spec.rowAction}.${row.id}`,
    label: row.detail ? `${row.label} ${row.detail}` : row.label,
    ...row.lockedReason ? { enabled: false, disabledReason: row.lockedReason } : {}
  })) : [];
  if (input.kind === "summary") {
    for (const item of input.view.shop) {
      rowActions.push({
        id: `${PROGRESS_ACTIONS.shopBuy}.${item.id}`,
        label: item.detail ? `${item.label} ${item.detail}` : item.label,
        ...item.lockedReason ? { enabled: false, disabledReason: item.lockedReason } : {}
      });
    }
    if (input.view.canOpenOmen) {
      rowActions.push({ id: "omen.open", label: "\u5947\u9047" });
    }
  }
  if (input.kind === "summary" || input.kind === "shop") {
    const reroll = rerollAction(input.view);
    if (reroll) {
      rowActions.push(reroll);
    }
  }
  const lines = [
    `\u6CE2 ${input.view.wave}`,
    `\u94B1 ${input.view.gold}`,
    ...input.view.deltas.map((d) => `${d.label} ${d.before} \u2192 ${d.after}`)
  ];
  return buildStateModel({
    screenId: input.kind,
    state: input.state,
    accessibleName: spec.accessibleName,
    reason: input.reason ?? input.view.note,
    emptyHint: input.state === "empty" ? spec.emptyHint : void 0,
    // 主行动就是安全继续路径，永不禁用（loading 由状态层统一压禁）。
    // 结算页有机缘可选时，「继续」等于放弃领取，文案要说清楚。
    primaryAction: {
      id: spec.continueAction,
      label: input.kind === "summary" && rows.length > 0 ? "\u4E0D\u9886\uFF0C\u7EE7\u7EED\u8D76\u8DEF" : spec.continueLabel
    },
    secondaryActions: rowActions,
    lines
  });
}

// src/screens/outcome.ts
var OUTCOME_ACTIONS = Object.freeze({
  commit: "outcome.commit",
  lobby: "outcome.lobby",
  skip: "outcome.skip",
  retryArt: "outcome.retry-art"
});
var SPECS3 = Object.freeze({
  defeat: {
    accessibleName: "\u8D25\u5C40",
    commitLabel: "\u8BB0\u4E0B\u8FD9\u4E00\u5C40",
    emptyHint: "\u8FD9\u4E00\u5C40\u6CA1\u6709\u7559\u4E0B\u660E\u7EC6\uFF0C\u4ECD\u53EF\u8BB0\u4E0B\u5E76\u56DE\u5385",
    reveals: false
  },
  victory: {
    accessibleName: "\u80DC\u5C40",
    commitLabel: "\u6536\u4E0B\u8FD9\u4E00\u5C40",
    emptyHint: "\u8FD9\u4E00\u5C40\u6CA1\u6709\u7559\u4E0B\u660E\u7EC6\uFF0C\u4ECD\u53EF\u6536\u4E0B\u5E76\u56DE\u5385",
    reveals: false
  },
  hatch: {
    accessibleName: "\u5B75\u5316",
    commitLabel: "\u6536\u4E0B\u8FD9\u4E00\u53EA",
    emptyHint: "\u86CB\u8FD8\u6CA1\u6709\u52A8\u9759\uFF0C\u7A0D\u540E\u518D\u6765",
    reveals: true
  }
});
function buildOutcomeModel(input) {
  const spec = SPECS3[input.kind];
  if (!spec) {
    throw new Error(`unknown outcome kind: ${String(input.kind)}`);
  }
  const view = input.view;
  const commit = {
    id: OUTCOME_ACTIONS.commit,
    label: spec.commitLabel,
    ...view.committed ? { enabled: false, disabledReason: "\u5DF2\u7ECF\u8BB0\u4E0B\u4E86\uFF0C\u4E0D\u4F1A\u91CD\u590D\u8BA1\u5165" } : view.art === "loading" ? { enabled: false, disabledReason: "\u6B63\u5728\u8F7D\u5165\uFF0C\u7A0D\u7B49\u4E00\u4E0B" } : {}
  };
  const secondary = [
    { id: OUTCOME_ACTIONS.lobby, label: input.kind === "defeat" ? "\u56DE\u5385\u518D\u6765" : "\u56DE\u5385" }
  ];
  if (spec.reveals && !input.skipped) {
    secondary.push({ id: OUTCOME_ACTIONS.skip, label: "\u8DF3\u8FC7" });
  }
  if (view.art === "error") {
    secondary.push({ id: OUTCOME_ACTIONS.retryArt, label: "\u91CD\u8BD5\u7ACB\u7ED8" });
  }
  const reveal = spec.reveals ? view.hatched : view.details;
  const lines = [
    view.won ? "\u8D62\u4E86\u8FD9\u4E00\u5C40" : "\u8FD9\u4E00\u5C40\u5230\u6B64\u4E3A\u6B62",
    `\u6CE2 ${view.wave}`,
    `\u94B1 ${view.gold}`,
    ...reveal.map((line) => `${line.label} ${line.value}`)
  ];
  return buildStateModel({
    screenId: input.kind,
    state: input.state,
    accessibleName: spec.accessibleName,
    reason: input.reason ?? (input.kind === "defeat" ? "\u8BB0\u4E0B\u4E4B\u540E\u56DE\u5385\uFF0C\u53EF\u4EE5\u518D\u5F00\u4E00\u5C40\u3002" : void 0),
    emptyHint: input.state === "empty" ? spec.emptyHint : void 0,
    primaryAction: commit,
    secondaryActions: secondary,
    lines
  });
}

// src/layout/box.ts
var EPS = 1e-6;
function overlaps(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.width + b.width - EPS && Math.abs(a.y - b.y) * 2 < a.height + b.height - EPS;
}
function inside(inner, width, height) {
  return inner.x - inner.width / 2 >= -width / 2 - EPS && inner.x + inner.width / 2 <= width / 2 + EPS && inner.y - inner.height / 2 >= -height / 2 - EPS && inner.y + inner.height / 2 <= height / 2 + EPS;
}

// src/layout/battle-layout.ts
var TOP_H = 64;
var COMMAND_H = 100;
var LOG_H = 84;
var PLATE_H = 112;
var ITEM_BAR_H = 52;
var ITEM_SIZE = 48;
function box(x, y, width, height) {
  return { x, y, width, height };
}
function commandGrid(originX, areaWidth, bottomY, pad, columns) {
  const commandW = columns === 1 ? areaWidth : (areaWidth - pad) / 2;
  const bottomRowY = bottomY + pad + COMMAND_H / 2;
  if (columns === 1) {
    const pitch = COMMAND_H + SPACE.md;
    return [
      box(originX, bottomRowY + pitch * 3, commandW, COMMAND_H),
      box(originX, bottomRowY + pitch * 2, commandW, COMMAND_H),
      box(originX, bottomRowY + pitch, commandW, COMMAND_H),
      box(originX, bottomRowY, commandW, COMMAND_H)
    ];
  }
  const topRowY = bottomRowY + COMMAND_H + SPACE.md;
  const leftX = originX - areaWidth / 2 + commandW / 2;
  const rightX = originX + areaWidth / 2 - commandW / 2;
  return [
    box(leftX, topRowY, commandW, COMMAND_H),
    box(rightX, topRowY, commandW, COMMAND_H),
    box(leftX, bottomRowY, commandW, COMMAND_H),
    box(rightX, bottomRowY, commandW, COMMAND_H)
  ];
}
function fieldActors(fieldLeft, fieldRight, fieldTop, fieldBottom, spanW) {
  const pad = SPACE.lg;
  const fieldW = fieldRight - fieldLeft;
  const fieldH = fieldTop - fieldBottom;
  const plateW = Math.min(spanW / 2 - pad, Math.max(260, fieldW * 0.42));
  const artRoom = fieldW - plateW - SPACE.md;
  const foeSize = Math.min(artRoom, fieldH * 0.48);
  const allySize = Math.min(artRoom, fieldH * 0.5);
  return {
    foePlate: box(fieldLeft + plateW / 2, fieldTop - PLATE_H / 2, plateW, PLATE_H),
    foeArt: box(fieldRight - foeSize / 2, fieldTop - foeSize / 2, foeSize, foeSize),
    allyArt: box(fieldLeft + allySize / 2, fieldBottom + allySize / 2, allySize, allySize),
    allyPlate: box(fieldRight - plateW / 2, fieldBottom + PLATE_H / 2, plateW, PLATE_H)
  };
}
function battleLayout(frame) {
  const pad = SPACE.lg;
  const width = frame.content.width;
  const height = frame.content.height;
  const helpSize = SPACE.xl + SPACE.md;
  const help = box(width / 2 - pad - helpSize / 2, height / 2 - pad - helpSize / 2, helpSize, helpSize);
  const topBarW = width - pad * 2 - helpSize - SPACE.sm;
  const topBar = box(-width / 2 + pad + topBarW / 2, height / 2 - pad - TOP_H / 2, topBarW, TOP_H);
  const items = box(0, topBar.y - TOP_H / 2 - SPACE.sm - ITEM_BAR_H / 2, width - pad * 2, ITEM_BAR_H);
  const columnStack = COMMAND_H * 4 + SPACE.md * 3;
  const stackedColumns = columnStack + pad * 2 <= height ? 1 : 2;
  if (frame.mode === "landscape") {
    const columnW = (width - pad * 2 - pad) / 2;
    const rightX = width / 2 - pad - columnW / 2;
    const commands2 = commandGrid(rightX, columnW, -height / 2, pad, stackedColumns);
    const itemsBottom = items.y - ITEM_BAR_H / 2;
    const log2 = box(-width / 2 + pad + columnW / 2, -height / 2 + pad + LOG_H / 2, columnW, LOG_H);
    const actionRow = box(rightX, itemsBottom - SPACE.sm - LOG_H / 2, columnW, LOG_H);
    const fieldTop2 = itemsBottom - SPACE.sm;
    const fieldBottom2 = log2.y + LOG_H / 2 + SPACE.sm;
    const fieldLeft = -width / 2 + pad;
    return {
      topBar,
      help,
      items,
      log: log2,
      commands: commands2,
      commandColumns: stackedColumns,
      actionRow,
      ...fieldActors(fieldLeft, fieldLeft + columnW, fieldTop2, fieldBottom2, columnW)
    };
  }
  const commands = commandGrid(0, width - pad * 2, -height / 2, pad, 2);
  const commandTop = commands[0].y + COMMAND_H / 2;
  const log = box(0, commandTop + pad + LOG_H / 2, width - pad * 2, LOG_H);
  const fieldTop = items.y - ITEM_BAR_H / 2 - SPACE.sm;
  const fieldBottom = log.y + LOG_H / 2 + pad;
  return {
    topBar,
    help,
    items,
    log,
    commands,
    commandColumns: 2,
    // 竖屏：操作行落在原战况栏的位置（就在命令区上方一行）。
    actionRow: log,
    ...fieldActors(-width / 2 + pad, width / 2 - pad, fieldTop, fieldBottom, width)
  };
}
function battlePanelLayout(frame, rowCount, actionCount) {
  const layout = battleLayout(frame);
  const cap = battlePanelRowCapacity(frame);
  const count = Math.max(0, Math.min(rowCount, cap));
  const cols = layout.commandColumns;
  const base = layout.commands;
  const colW = base[0].width;
  const rowH = COMMAND_H;
  const rowGap = SPACE.md;
  const totalRows = Math.ceil(count / cols);
  const bottomRowY = base[(Math.ceil(4 / cols) - 1) * cols].y;
  const skills = [];
  for (let index = 0; index < count; index++) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const y = bottomRowY + (totalRows - 1 - row) * (rowH + rowGap);
    skills.push(box(col === 0 ? base[0].x : base[1].x, y, colW, rowH));
  }
  const anchor = layout.actionRow;
  const gap = SPACE.md;
  const actionY = frame.mode === "landscape" ? anchor.y : anchor.y + Math.max(0, totalRows - 2) * (rowH + rowGap);
  const actions = [];
  const left = anchor.x - anchor.width / 2;
  if (actionCount <= 1) {
    actions.push(box(anchor.x, actionY, anchor.width, anchor.height));
  } else {
    const first = (anchor.width - gap * (actionCount - 1)) * (actionCount === 2 ? 0.6 : 0.4);
    const rest = (anchor.width - gap * (actionCount - 1) - first) / (actionCount - 1);
    let x = left;
    for (let index = 0; index < actionCount; index++) {
      const width = index === 0 ? first : rest;
      actions.push(box(x + width / 2, actionY, width, anchor.height));
      x += width + gap;
    }
  }
  return { skills, actions };
}
function battlePanelRowCapacity(frame) {
  const layout = battleLayout(frame);
  const cols = layout.commandColumns;
  const rowH = COMMAND_H;
  const rowGap = SPACE.md;
  const lastRowIndex = (Math.ceil(4 / cols) - 1) * cols;
  const bottomEdge = layout.commands[lastRowIndex].y - rowH / 2;
  const ceiling = frame.mode === "landscape" ? layout.items.y - layout.items.height / 2 - SPACE.sm : Math.min(
    layout.allyArt.y - layout.allyArt.height / 2,
    layout.allyPlate.y - layout.allyPlate.height / 2
  ) - SPACE.sm;
  const usable = ceiling - bottomEdge - LOG_H - rowGap;
  const rows = Math.max(2, Math.floor((usable + rowGap) / (rowH + rowGap)));
  return rows * cols;
}
function battleItemSlots(frame, count) {
  const bar = battleLayout(frame).items;
  const gap = SPACE.xs;
  const perRow = Math.max(1, Math.floor((bar.width + gap) / (ITEM_SIZE + gap)));
  const shown = count <= perRow ? count : perRow;
  const slots = [];
  const left = bar.x - bar.width / 2;
  for (let index = 0; index < shown; index++) {
    slots.push(box(left + ITEM_SIZE / 2 + index * (ITEM_SIZE + gap), bar.y, ITEM_SIZE, ITEM_SIZE));
  }
  return { slots, overflow: count <= perRow ? 0 : count - perRow + 1 };
}
function itemTooltipBox(anchor, frame) {
  const width = Math.min(frame.content.width - SPACE.lg * 2, 360);
  const height = 96;
  const half = frame.content.width / 2;
  const x = Math.max(-half + SPACE.lg + width / 2, Math.min(half - SPACE.lg - width / 2, anchor.x));
  const y = anchor.y - anchor.height / 2 - SPACE.sm - height / 2;
  return box(x, y, width, height);
}

// src/layout/title-layout.ts
var TITLE_H = 104;
var SUBTITLE_H = 52;
var PRIMARY_H = 92;
var CELL_H = 76;
var HINT_H = 44;
function box2(x, y, width, height) {
  return { x, y, width, height };
}
function rowsOf(count) {
  return Math.max(0, Math.ceil(count / 2));
}
function gridHeight(count, gap) {
  const rows = rowsOf(count);
  if (rows === 0) {
    return 0;
  }
  return rows * CELL_H + (rows - 1) * gap;
}
function gridBoxes(originX, top, count, cellW, gap) {
  const gridW = cellW * 2 + gap;
  const left = originX - gridW / 2;
  const boxes = [];
  for (let index = 0; index < count; index++) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    boxes.push(
      box2(left + cellW / 2 + col * (cellW + gap), top - CELL_H / 2 - row * (CELL_H + gap), cellW, CELL_H)
    );
  }
  return boxes;
}
function portraitLayout(width, height, count) {
  const pad = SPACE.lg;
  const gap = SPACE.md;
  const contentW = width - pad * 2;
  const menuH = gridHeight(count, gap);
  const fixed = TITLE_H + SUBTITLE_H + PRIMARY_H + menuH + HINT_H;
  const room = height - pad * 2 - fixed - gap * 5;
  const mascotH = Math.min(contentW, height * 0.4, Math.max(height * 0.2, room));
  const extra = height - pad * 2 - fixed - mascotH - gap * 5;
  const step = gap + Math.max(0, extra) / 5;
  let edge = height / 2 - pad;
  const take = (blockH, blockW) => {
    const placed = box2(0, edge - blockH / 2, blockW, blockH);
    edge -= blockH + step;
    return placed;
  };
  const title = take(TITLE_H, contentW);
  const subtitle = take(SUBTITLE_H, contentW * 0.62);
  const mascot = take(mascotH, mascotH);
  const primary = take(PRIMARY_H, contentW);
  const cells = gridBoxes(0, edge, count, (contentW - gap) / 2, gap);
  edge -= menuH + step;
  const hint = take(HINT_H, contentW);
  return { title, subtitle, mascot, primary, hint, grid: cells };
}
function landscapeLayout(width, height, count) {
  const pad = SPACE.lg;
  const gap = SPACE.md;
  const columnW = (width - pad * 3) / 2;
  const leftX = -width / 2 + pad + columnW / 2;
  const rightX = width / 2 - pad - columnW / 2;
  const hint = box2(0, -height / 2 + pad + HINT_H / 2, width - pad * 2, HINT_H);
  const columnTop = height / 2 - pad;
  const columnBottom = hint.y + HINT_H / 2 + gap;
  const title = box2(leftX, columnTop - TITLE_H / 2, columnW, TITLE_H);
  const subtitle = box2(leftX, title.y - TITLE_H / 2 - gap - SUBTITLE_H / 2, columnW * 0.8, SUBTITLE_H);
  const mascotTop = subtitle.y - SUBTITLE_H / 2 - gap;
  const mascotRoom = mascotTop - columnBottom;
  const mascotSize = Math.min(columnW, Math.max(height * 0.2, mascotRoom));
  const mascot = box2(leftX, columnBottom + (mascotTop - columnBottom) / 2, mascotSize, mascotSize);
  const primary = box2(rightX, columnTop - PRIMARY_H / 2, columnW, PRIMARY_H);
  const cells = gridBoxes(rightX, primary.y - PRIMARY_H / 2 - gap, count, (columnW - gap) / 2, gap);
  return { title, subtitle, mascot, primary, hint, grid: cells };
}
function titleLayout(frame, secondaryCount) {
  const width = frame.content.width;
  const height = frame.content.height;
  if (frame.mode === "landscape") {
    return landscapeLayout(width, height, secondaryCount);
  }
  return portraitLayout(width, height, secondaryCount);
}

// src/layout/starter-layout.ts
var TITLE_H2 = 72;
var DETAIL_H = 160;
var BUTTON_H2 = 88;
function box3(x, y, width, height) {
  return { x, y, width, height };
}
function starterLayout(frame, cardCount) {
  const width = frame.content.width;
  const height = frame.content.height;
  const pad = SPACE.lg;
  const gap = SPACE.md;
  const cardGap = SPACE.lg;
  const contentW = width - pad * 2;
  const title = box3(0, height / 2 - pad - TITLE_H2 / 2, contentW, TITLE_H2);
  const buttonY = -height / 2 + pad + BUTTON_H2 / 2;
  const backW = contentW * 0.3;
  const confirmW = contentW - backW - gap;
  const back = box3(-contentW / 2 + backW / 2, buttonY, backW, BUTTON_H2);
  const confirm = box3(contentW / 2 - confirmW / 2, buttonY, confirmW, BUTTON_H2);
  const detail = box3(0, buttonY + BUTTON_H2 / 2 + gap + DETAIL_H / 2, contentW, DETAIL_H);
  const bandTop = title.y - TITLE_H2 / 2 - gap;
  const bandBottom = detail.y + DETAIL_H / 2 + gap;
  const band = Math.max(0, bandTop - bandBottom);
  const count = Math.max(0, cardCount);
  const inset = SPACE.sm;
  const btnH = SPACE.xl + SPACE.md;
  const cards = [];
  const arts = [];
  const buttons = [];
  if (width < height) {
    const cardH = count > 0 ? Math.min((band - cardGap * (count - 1)) / count, contentW * 0.6) : 0;
    const stackH = count * cardH + Math.max(0, count - 1) * cardGap;
    const top = (bandTop + bandBottom) / 2 + stackH / 2;
    const side = cardH - inset * 2;
    for (let index = 0; index < count; index++) {
      const y = top - cardH / 2 - index * (cardH + cardGap);
      cards.push(box3(0, y, contentW, cardH));
      const artX = -contentW / 2 + inset + side / 2;
      arts.push(box3(artX, y, side, side));
      const textLeft = artX + side / 2 + inset;
      const textW = contentW / 2 - inset - textLeft;
      buttons.push(box3(textLeft + textW / 2, y, textW, btnH));
    }
  } else {
    const cardH = band;
    const cardY = (bandTop + bandBottom) / 2;
    const cardW = count > 0 ? (contentW - cardGap * (count - 1)) / count : 0;
    const side = Math.max(0, Math.min(cardW - inset * 2, cardH - btnH - inset * 3));
    for (let index = 0; index < count; index++) {
      const rowW = count * cardW + (count - 1) * cardGap;
      const x = -rowW / 2 + cardW / 2 + index * (cardW + cardGap);
      cards.push(box3(x, cardY, cardW, cardH));
      arts.push(box3(x, cardY + cardH / 2 - inset - side / 2, side, side));
      buttons.push(box3(x, cardY - cardH / 2 + inset + btnH / 2, cardW - inset * 2, btnH));
    }
  }
  return { title, cards, arts, buttons, detail, confirm, back };
}

// src/layout/hp.ts
var LOW = 0.25;
function hpRatio(hp, maxHp) {
  if (!(maxHp > 0)) {
    return 0;
  }
  return Math.max(0, Math.min(1, hp / maxHp));
}
function hpTone(side, ratio) {
  return ratio <= LOW ? "low" : side;
}

// src/dispatch.ts
var ROUTES = Object.freeze({
  [TITLE_ACTIONS.startRun]: "mode",
  [TITLE_ACTIONS.openSettings]: "settings",
  [TITLE_ACTIONS.openCodex]: "codex-list",
  [TITLE_ACTIONS.openEggs]: "eggs",
  [TITLE_ACTIONS.openAchievements]: "achievements",
  [TITLE_ACTIONS.openStats]: "stats",
  [TITLE_ACTIONS.openSlots]: "slots",
  [TITLE_ACTIONS.openGlossary]: "glossary"
});
function resolveAction(actionId) {
  const route = ROUTES[actionId];
  if (route) {
    return Object.freeze({ kind: "route", to: route });
  }
  if (actionId.startsWith(MODE_ACTION_PREFIX)) {
    const mode = actionId.slice(MODE_ACTION_PREFIX.length);
    if (mode) {
      return Object.freeze({
        kind: "command",
        command: "select-mode",
        payload: Object.freeze({ mode })
      });
    }
  }
  if (actionId.startsWith(NAV_BACK_PREFIX)) {
    const to = actionId.slice(NAV_BACK_PREFIX.length);
    if (to) {
      return Object.freeze({ kind: "route", to });
    }
  }
  const lobby = resolveLobbyAction(actionId);
  if (lobby) {
    return lobby;
  }
  const live = resolveLiveRunAction(actionId);
  if (live) {
    return live;
  }
  throw new Error(`unknown action: ${actionId || "(empty)"}`);
}
function command(name, payload = {}) {
  return Object.freeze({
    kind: "command",
    command: name,
    payload: Object.freeze(payload)
  });
}
function resolveLiveRunAction(actionId) {
  const NULLARY = /* @__PURE__ */ new Set([
    "battle.art",
    "battle.party",
    "battle.bag",
    "battle.flee",
    "summary.continue",
    "shop.leave",
    "shop.reroll",
    "omen.skip",
    "omen.open",
    "map.rest",
    "outcome.commit",
    "outcome.lobby",
    "outcome.skip",
    "outcome.retry-art",
    "starter.confirm",
    "starter.back",
    "starter.retry-art",
    "overlay.cancel",
    "catch.skip"
  ]);
  if (NULLARY.has(actionId)) {
    return command(actionId);
  }
  const OVERLAY_NS = ["arts", "switch", "party", "bag", "target", "catch"];
  for (const ns of OVERLAY_NS) {
    const pickPrefix = `${ns}.pick.`;
    const inspectPrefix = `${ns}.inspect.`;
    const usePrefix = `${ns}.use.`;
    const throwPrefix = `${ns}.throw.`;
    for (const [prefix, verb] of [
      [pickPrefix, "pick"],
      [inspectPrefix, "inspect"],
      [usePrefix, "use"],
      [throwPrefix, "throw"]
    ]) {
      if (actionId.startsWith(prefix)) {
        const arg = actionId.slice(prefix.length);
        if (arg === "confirm") {
          return command(`${ns}.confirm`);
        }
        if (arg) {
          return command(`${ns}.${verb}`, { id: arg });
        }
      }
    }
  }
  const missScreens = ["battle", ...OVERLAY_NS];
  for (const screen of missScreens) {
    if (actionId === `${screen}.miss`) {
      return command("battle.miss", { screen });
    }
  }
  for (const [prefix, name] of [
    ["shop.buy.", "shop.buy"],
    ["map.enter.", "map.enter"],
    ["starter.pick.", "starter.pick"],
    ["omen.pick.", "omen.pick"],
    ["summary.pick.", "summary.pick"]
  ]) {
    if (actionId.startsWith(prefix)) {
      const id = actionId.slice(prefix.length);
      if (id) {
        return command(name, { id });
      }
    }
  }
  return null;
}
function resolveLobbyAction(actionId) {
  const known = new Set(Object.values(LOBBY_ACTIONS));
  for (const base of known) {
    if (actionId === base) {
      return Object.freeze({
        kind: "command",
        command: base,
        payload: Object.freeze({})
      });
    }
    if (actionId.startsWith(`${base}.`)) {
      const arg = actionId.slice(base.length + 1);
      if (arg) {
        return Object.freeze({
          kind: "command",
          command: base,
          payload: Object.freeze({ arg })
        });
      }
    }
  }
  if (actionId.startsWith("settings.tab.")) {
    const tab = actionId.slice("settings.tab.".length);
    if (tab) {
      return Object.freeze({
        kind: "command",
        command: "settings.select-tab",
        payload: Object.freeze({ tab })
      });
    }
  }
  return null;
}

// src/route-after.ts
var OVERLAY_PREFIXES = ["arts.", "switch.", "party.", "bag.", "target.", "catch."];
function staysOnOverlay(command2) {
  return OVERLAY_PREFIXES.some((prefix) => command2.startsWith(prefix));
}
var nextScreen = {
  battle: "battle",
  catch: "catch",
  map: "map",
  omen: "omen",
  victory: "victory",
  defeat: "defeat"
};
function routeAfterCommand(input) {
  switch (input.command) {
    case "select-mode":
    case "starter.pick":
      return "starter";
    case "starter.back":
      return "mode";
    case "outcome.lobby":
      return "title";
    case "codex-list.open-entry":
      return "codex-entry";
    case "codex-entry.back":
      return "codex-list";
    case "battle.art":
      return input.phase === "battle" ? "arts" : nextScreen[input.phase] ?? input.current;
    case "battle.party":
      return "party";
    case "battle.bag":
      return "bag";
    case "overlay.cancel":
      return input.phase === "catch" ? "catch" : "battle";
    case "battle.miss":
      return input.current;
    default:
      break;
  }
  if (input.phase === "battle") {
    if (input.waitingFor === "target") {
      return "target";
    }
    if (input.waitingFor === "switch") {
      return "switch";
    }
    if (input.command.endsWith(".confirm")) {
      return "battle";
    }
  }
  if (staysOnOverlay(input.command) && (input.phase === "battle" || input.phase === "catch")) {
    return input.current;
  }
  if (input.phase === "boon") {
    return input.current === "shop" ? "shop" : "summary";
  }
  return nextScreen[input.phase] ?? input.current;
}

// src/overlay-stack.ts
var OVERLAY_SCREENS = ["arts", "switch", "party", "bag", "target", "catch"];
var OVERLAY_SET = new Set(OVERLAY_SCREENS);
function emptyOverlayStack() {
  return Object.freeze({ layers: Object.freeze([]) });
}
function topOverlay(stack) {
  return stack.layers.length === 0 ? null : stack.layers[stack.layers.length - 1];
}
function openOverlay(stack, layer) {
  if (!OVERLAY_SET.has(layer.screenId)) {
    throw new Error(`not an overlay screen: ${layer.screenId}`);
  }
  const top = topOverlay(stack);
  if (top && top.screenId === layer.screenId) {
    throw new Error(`overlay ${layer.screenId} is already open`);
  }
  return Object.freeze({
    layers: Object.freeze([...stack.layers, Object.freeze({ ...layer })])
  });
}
function closeOverlay(stack) {
  const top = topOverlay(stack);
  if (!top) {
    return Object.freeze({ stack: emptyOverlayStack(), focusActionId: null });
  }
  return Object.freeze({
    stack: Object.freeze({ layers: Object.freeze(stack.layers.slice(0, -1)) }),
    focusActionId: top.triggerActionId
  });
}

// src/audit/matrix.ts
var ORIENTATIONS = ["portrait", "landscape"];
function cellKey(cell) {
  return `${cell.screenId}|${cell.state}|${cell.orientation}`;
}
function expectedMatrix() {
  const cells = [];
  for (const screenId of SCREEN_IDS) {
    for (const state of STATE_IDS) {
      for (const orientation of ORIENTATIONS) {
        cells.push(Object.freeze({ screenId, state, orientation }));
      }
    }
  }
  return Object.freeze(cells);
}
var MATRIX_SIZE = SCREEN_IDS.length * STATE_IDS.length * ORIENTATIONS.length;
function auditMatrix(covered) {
  const have = new Set(covered.map(cellKey));
  const gaps = [];
  for (const screenId of SCREEN_IDS) {
    const screenCells = expectedMatrix().filter((c) => c.screenId === screenId);
    const missing = screenCells.filter((c) => !have.has(cellKey(c)));
    if (missing.length === 0) {
      continue;
    }
    if (missing.length === screenCells.length) {
      gaps.push({ kind: "screen", detail: screenId });
      continue;
    }
    for (const state of STATE_IDS) {
      const stateCells = screenCells.filter((c) => c.state === state);
      const stateMissing = stateCells.filter((c) => !have.has(cellKey(c)));
      if (stateMissing.length === stateCells.length) {
        gaps.push({ kind: "state", detail: `${screenId}/${state}` });
      } else {
        for (const cell of stateMissing) {
          gaps.push({ kind: "orientation", detail: `${screenId}/${state}/${cell.orientation}` });
        }
      }
    }
  }
  const covered0 = expectedMatrix().filter((c) => have.has(cellKey(c))).length;
  return Object.freeze({
    expected: MATRIX_SIZE,
    covered: covered0,
    gaps: Object.freeze(gaps),
    ok: gaps.length === 0 && covered0 === MATRIX_SIZE
  });
}

// src/audit/a11y-audit.ts
function auditA11y(input) {
  const findings = [];
  let checked = 0;
  for (const item of input.contrast ?? []) {
    checked += 1;
    const role = item.role ?? "body";
    const ratio = contrastRatio(item.fg, item.bg);
    const need = thresholdFor(role);
    if (!Number.isFinite(ratio)) {
      findings.push({ kind: "contrast", label: item.label, detail: "\u914D\u8272\u65E0\u6CD5\u8BA1\u7B97\u5BF9\u6BD4\u5EA6" });
      continue;
    }
    if (ratio < need) {
      findings.push({
        kind: "contrast",
        label: item.label,
        detail: `${ratio.toFixed(2)}:1 \u4F4E\u4E8E ${need}:1`
      });
    }
  }
  for (const item of input.hitAreas ?? []) {
    checked += 1;
    if (!hitAreaOk(item.box)) {
      findings.push({
        kind: "hit-area",
        label: item.label,
        detail: `${item.box.width}x${item.box.height} \u5C0F\u4E8E ${MIN_HIT_SIZE}`
      });
    }
  }
  for (const item of input.focus ?? []) {
    checked += 1;
    const seen = /* @__PURE__ */ new Set();
    for (const id of item.order) {
      if (seen.has(id)) {
        findings.push({ kind: "focus", label: item.label, detail: `\u7126\u70B9\u987A\u5E8F\u91CD\u590D ${id}` });
      }
      seen.add(id);
    }
    const disabled = new Set(item.disabled);
    for (const id of item.order) {
      if (disabled.has(id)) {
        findings.push({ kind: "focus", label: item.label, detail: `\u7126\u70B9\u505C\u5728\u7981\u7528\u9879 ${id}` });
      }
    }
    if (item.order.length === 0) {
      findings.push({ kind: "focus", label: item.label, detail: "\u7126\u70B9\u987A\u5E8F\u4E3A\u7A7A" });
    }
  }
  for (const item of input.textScale ?? []) {
    checked += 1;
    if (!fitsScaledText({
      box: item.box,
      fontSize: item.fontSize,
      lines: item.lines,
      scale: item.scale
    })) {
      findings.push({
        kind: "text-scale",
        label: item.label,
        detail: `${item.scale * 100}% \u6587\u672C\u6EA2\u51FA`
      });
    }
  }
  for (const item of input.motion ?? []) {
    checked += 1;
    const capped = motionDurationMs(item.durationMs, item.reduceMotion);
    if (item.reduceMotion && capped > MOTION.reducedMaxMs) {
      findings.push({
        kind: "motion",
        label: item.label,
        detail: `${capped} ms \u8D85\u8FC7\u51CF\u5C11\u52A8\u6548\u4E0A\u9650 ${MOTION.reducedMaxMs} ms`
      });
    }
  }
  return Object.freeze({
    checked,
    findings: Object.freeze(findings),
    ok: findings.length === 0
  });
}

// src/audit/budget.ts
var BUDGET = Object.freeze({
  /** 峰值 Draw Call 上限。 */
  maxDrawCalls: 120,
  /** 主包字节上限：4 MiB。 */
  maxMainPackBytes: 4 * 1024 * 1024,
  /** 帧率下限（95 分位）。 */
  minFps: 50,
  /** 运行内存上限：MiB。 */
  maxMemoryMiB: 350
});
function auditBudget(samples) {
  const violations = [];
  for (const sample of samples) {
    if (sample.drawCalls !== void 0 && sample.drawCalls > BUDGET.maxDrawCalls) {
      violations.push({
        label: sample.label,
        metric: "drawCalls",
        actual: sample.drawCalls,
        limit: BUDGET.maxDrawCalls
      });
    }
    if (sample.mainPackBytes !== void 0 && sample.mainPackBytes > BUDGET.maxMainPackBytes) {
      violations.push({
        label: sample.label,
        metric: "mainPackBytes",
        actual: sample.mainPackBytes,
        limit: BUDGET.maxMainPackBytes
      });
    }
    if (sample.fps !== void 0 && sample.fps < BUDGET.minFps) {
      violations.push({
        label: sample.label,
        metric: "fps",
        actual: sample.fps,
        limit: BUDGET.minFps
      });
    }
    if (sample.memoryMiB !== void 0 && sample.memoryMiB > BUDGET.maxMemoryMiB) {
      violations.push({
        label: sample.label,
        metric: "memoryMiB",
        actual: sample.memoryMiB,
        limit: BUDGET.maxMemoryMiB
      });
    }
  }
  return Object.freeze({
    checked: samples.length,
    violations: Object.freeze(violations),
    ok: violations.length === 0
  });
}
export {
  ART_FX,
  BATTLE_ACTIONS,
  BUDGET,
  COLOR,
  CONTRAST_BODY,
  CONTRAST_LARGE,
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  DIAGNOSTICS_SCREEN_ID,
  HP_COLOR,
  INK_FX,
  LOBBY_ACTIONS,
  LONG_PRESS_MS,
  MATCH_MARK,
  MATRIX_SIZE,
  MIN_HIT_SIZE,
  MODE_ACTION_PREFIX,
  MOTION,
  NAV_BACK_PREFIX,
  ORIENTATIONS,
  OUTCOME_ACTIONS,
  OVERLAY_ACTIONS,
  OVERLAY_SCREENS,
  PROGRESS_ACTIONS,
  RADIUS,
  SCREEN_IDS,
  SCREEN_MANIFEST,
  SCROLL_FX,
  SPACE,
  STARTER_ACTIONS,
  STATE_IDS,
  TITLE_ACTIONS,
  TYPE,
  assertContrast,
  assertHitArea,
  auditA11y,
  auditBudget,
  auditMatrix,
  backActionFor,
  backButtonLayout,
  battleItemSlots,
  battleLayout,
  battlePanelLayout,
  battlePanelRowCapacity,
  buildAchievementsModel,
  buildArtDetailSheet,
  buildBattleModel,
  buildCodexEntryModel,
  buildCodexListModel,
  buildDiagnosticsModel,
  buildEggsModel,
  buildGlossaryModel,
  buildModeModel,
  buildOutcomeModel,
  buildOverlayModel,
  buildProgressModel,
  buildResponsiveFrame,
  buildScreenModel,
  buildSettingsModel,
  buildSlotsModel,
  buildStarterModel,
  buildStateModel,
  buildStatsModel,
  buildTitleModel,
  buildTypeChartModel,
  buildViewport,
  cellKey,
  chartMod,
  closeOverlay,
  contentCenterOffset,
  contrastRatio,
  emptyOverlayStack,
  estimateTextLines,
  expectedMatrix,
  fitsScaledText,
  hasMark,
  hitAreaOk,
  hpRatio,
  hpTone,
  inkToneForAffinity,
  inside,
  isPresentationOwned,
  isScreenId,
  itemTooltipBox,
  matchColor,
  matchupOfMod,
  modText,
  motionDurationMs,
  openOverlay,
  overlaps,
  preferOverlayId,
  pressKind,
  relativeLuminance,
  resolveAction,
  routeAfterCommand,
  selectRenderer,
  settingsTabName,
  splitSubcopy,
  starterLayout,
  thresholdFor,
  titleLayout,
  toHex,
  toRgba,
  topOverlay,
  truncationFor,
  withRenderer
};
