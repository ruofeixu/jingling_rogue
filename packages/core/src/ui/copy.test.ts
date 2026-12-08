import { describe, expect, it } from "vitest";
import { getArt } from "../tables/load-tables.ts";
import { boonKindLabel, runHarvestLines, formatAffinityRule, formatAilment, formatArtHint, formatArtPlay, formatBattleNudge, formatBoonHint, formatBoonTaken, formatCodexEntry, formatCodexLog, formatCodexSheet, formatEggTier, formatEncounterHint, formatFooter, formatMatchWord, formatMiss, formatNextHint, formatRunHarvest, formatRunSummary, formatSealResult, formatSpentArt, formatStrike, GLOSSARY, CODEX_PAGE_SIZE, listCodexSpirits } from "./copy.ts";
import { PORTRAIT_IDS } from "../assets/manifest.ts";
import { loadTables } from "../tables/load-tables.ts";

describe("boon kind labels", () => {
  it("names every kind in the table without falling back to the raw id", () => {
    const kinds = [...new Set(loadTables().boons.map((row) => row.kind))];
    expect(kinds.length).toBeGreaterThan(20);
    for (const kind of kinds) {
      const label = boonKindLabel(kind);
      expect([kind, label]).not.toEqual([kind, kind]);
      expect([kind, label]).not.toEqual([kind, "增益"]);
      expect(label.length).toBeLessThanOrEqual(2);
    }
  });
});

describe("egg tier copy", () => {
  it("names egg tiers in Chinese instead of leaking fan/shang ids", () => {
    expect(formatEggTier("fan")).toBe("凡");
    expect(formatEggTier("shang")).toBe("上");
    expect(formatEggTier("te")).toBe("特");
    expect(formatEggTier("epic")).toBe("奇");
  });
});

describe("affinity match copy", () => {
  it("names double damage as 克制 and half damage as 受制", () => {
    expect(formatMatchWord(2)).toBe("克制");
    expect(formatMatchWord(4)).toBe("克制");
    expect(formatMatchWord(0.5)).toBe("受制");
    expect(formatMatchWord(1)).toBe("平常");
  });

  it("tells a new player what flame beats and fears", () => {
    expect(formatAffinityRule(["炎"])).toBe("克木、霜，怕潮、岩");
    expect(formatAffinityRule(["flame"])).toBe("克木、霜，怕潮、岩");
  });

  it("points at the art that beats the foe", () => {
    const line = formatEncounterHint({
      prefix: "遭遇开始。",
      foeName: "灯蛾",
      foeAffinities: ["wood"],
      arts: [{ name: "灶爪余", affinity: "flame" }],
    });
    expect(line).toBe("遭遇开始。灯蛾属木。「灶爪余」克制，点它出招。");
  });

  it("says the hit was super effective and how much hp was lost", () => {
    expect(
      formatStrike({
        artName: "灶爪余",
        artAffinity: "flame",
        foeAffinities: ["wood"],
        foeName: "灯蛾",
        dealt: 18,
        foeDown: false,
        taken: 6,
      }),
    ).toBe("灶爪余克制，灯蛾掉18，你掉6。");
  });

  it("writes the eight-type chart into the glossary", () => {
    expect(GLOSSARY.find((row) => row.term === "灵性")?.body).toContain("炎克木霜");
    expect(GLOSSARY.find((row) => row.term === "灵性")?.body).toContain("克制");
  });
});

describe("ailment copy", () => {
  it("names known ailments in Chinese and never stringifies the object", () => {
    expect(formatAilment(null)).toBeNull();
    expect(formatAilment({ kind: "burn" })).toBe("灼");
    expect(formatAilment({ kind: "poison" })).toBe("毒");
    expect(formatAilment({ kind: "paralyze" })).toBe("麻");
    expect(formatAilment({ kind: "toxic", layers: 1 })).toBe("剧毒");
    expect(formatAilment({ kind: "toxic", layers: 3 })).toBe("剧毒×3");
    expect(formatAilment({ kind: "sleep", turns: 2 })).toBe("歇");
    expect(formatAilment({ kind: "freeze" })).toBe("冰");
    expect(formatAilment({ kind: "burn" })).not.toMatch(/object Object/);
  });
});

describe("battle and glossary copy", () => {
  it("summarizes art effects for slips and play log", () => {
    const art = getArt("cinder_claw");
    expect(formatArtHint(art.effects, art.power)).toBe("伤40");
    expect(formatArtPlay("灶狸", art)).toBe("灶狸 使出 灶爪。炎 • 伤40");
    expect(formatArtPlay("灶狸", null)).toContain("竭力一击");
  });

  it("explains lobby terms", () => {
    const terms = GLOSSARY.map((row) => row.term);
    expect(terms).toEqual(expect.arrayContaining(["精怪", "契录", "术法", "灵力", "镇物", "机缘", "契印", "卵房"]));
    expect(GLOSSARY.find((row) => row.term === "契录")?.body).toMatch(/名册/);
  });

  it("explains shop boons", () => {
    expect(formatBoonHint("atk", 4)).toBe("本局全队攻+4");
    expect(formatBoonHint("catch", 0.08)).toBe("收契率+8%");
    expect(formatBoonHint("ether", 10)).toMatch(/放进囊中/);
    expect(formatBoonHint("ether", 10, "bag")).toBe("回复灵力");
    expect(formatBoonTaken("铁爪", "本局全队攻+4")).toBe("带走铁爪。本局全队攻+4");
  });

  it("lists gold, party, and taken boons in the run summary", () => {
    expect(
      formatRunSummary({
        gold: 1000,
        potions: 2,
        seals: [5, 0, 0, 0, 0],
        partyIds: ["zao_li"],
        boonIds: ["iron_claw"],
      }),
    ).toContain("金 1000");
    expect(
      formatRunSummary({
        gold: 1000,
        potions: 2,
        seals: [5, 0, 0, 0, 0],
        partyIds: ["zao_li"],
        boonIds: ["iron_claw"],
      }),
    ).toMatch(/铁爪/);
  });

  it("formats seal throw feedback", () => {
    expect(formatSealResult("井蛛", true, 0.42)).toBe("井蛛 收契成功（42%）");
    expect(formatSealResult("井蛛", false, 0.08)).toBe("井蛛 挣脱了（8%）");
  });

  it("tells the next tap and names illegal taps", () => {
    expect(formatNextHint("command")).toMatch(/点「术」/);
    expect(formatNextHint("arts")).toMatch(/返回/);
    expect(formatNextHint("catch")).toMatch(/镇物/);
    expect(formatNextHint("target")).toMatch(/点/);
    expect(formatNextHint("map")).toMatch(/境/);
    expect(formatMiss()).toMatch(/空/);
    expect(formatMiss("command")).toMatch(/术/);
    expect(formatMiss("switch")).toMatch(/名字/);
    expect(formatMiss("arts")).toMatch(/术签/);
    expect(formatMiss("target")).toMatch(/精怪/);
    expect(formatMiss("target")).not.toMatch(/高亮的指令/);
    expect(formatSpentArt("灶爪")).toMatch(/灵力已尽/);
    expect(formatFooter("eggs", "孵卵处。卵 0")).toBe("点机开卵，或兑孵券。");
    expect(formatFooter("glossary", "精怪：隙中的生灵。")).toMatch(/词条/);
    expect(formatFooter("battle", "井蛛 出现了。")).toBe("井蛛 出现了。");
  });

  it("nudges switch or bag from visible battle info", () => {
    expect(
      formatBattleNudge({
        foeAffinities: ["tide"],
        activeArts: ["flame"],
        benchArts: [["wood"]],
        hpRatio: 1,
        potions: 0,
      }),
    ).toMatch(/换人/);
    expect(
      formatBattleNudge({
        foeAffinities: ["wood"],
        activeArts: ["flame"],
        benchArts: [],
        hpRatio: 0.4,
        potions: 1,
      }),
    ).toMatch(/囊/);
    expect(
      formatBattleNudge({
        foeAffinities: ["wood"],
        activeArts: ["flame"],
        benchArts: [],
        hpRatio: 1,
        potions: 1,
      }),
    ).toBe("");
  });

  it("lists stats, pact, and realm on a codex card", () => {
    const sheet = formatCodexSheet("zao_li");
    expect(sheet.headline).toMatch(/灶狸/);
    expect(sheet.headline).toMatch(/炎/);
    expect(sheet.stats).toMatch(/体36/);
    expect(sheet.stats).toMatch(/攻20/);
    expect(sheet.stats).toMatch(/守14/);
    expect(sheet.stats).toMatch(/迅18/);
    expect(sheet.pact).toMatch(/守灶/);
    expect(sheet.pact).toMatch(/炎伤微增/);
    expect(sheet.evo).toMatch(/丹狸/);
    expect(formatCodexEntry("zao_li")).toMatch(/魂契/);
    expect(formatCodexLog("zao_li")).toMatch(/魂契/);
    expect(formatCodexLog("zao_li")).not.toMatch(/年画|卡通/);
    expect(formatCodexLog("zhen_yue")).toMatch(/魂契/);
    expect(formatCodexLog("zhen_yue")).not.toMatch(/立绘/);
  });

  it("pages the 契录 sixteen at a time with portraits first", () => {
    expect(CODEX_PAGE_SIZE).toBe(16);
    const rows = listCodexSpirits();
    expect(rows.length).toBeGreaterThan(16);
    expect(rows.slice(0, 27).every((row) => PORTRAIT_IDS.has(row.id))).toBe(true);
    expect(rows.slice(27).some((row) => PORTRAIT_IDS.has(row.id))).toBe(false);
  });

  it("splits the harvest into 见 / 收 / 灵糖 lines the outcome page can show as details", () => {
    const plain = runHarvestLines({ seen: 3, caught: 1, candy: 0 });
    expect(plain.map((line) => line.label)).toEqual(["见", "收"]);
    expect(plain.map((line) => line.value)).toEqual(["3", "1"]);

    const withCandy = runHarvestLines({ seen: 30, caught: 12, candy: 40, unlocked: true });
    expect(withCandy.map((line) => `${line.label} ${line.value}`.trim())).toEqual([
      "见 30",
      "收 12",
      "灵糖 40",
      "新解锁",
    ]);
    // 字符串仍是同一句：详情行与战况行不会各写一套数字。
    expect(formatRunHarvest({ seen: 30, caught: 12, candy: 40, unlocked: true })).toBe(
      "见 30  收 12  灵糖 40  新解锁",
    );
  });

  it("names seen, caught, and candy on the harvest line", () => {
    expect(formatRunHarvest({ seen: 3, caught: 1, candy: 0 })).toMatch(/见/);
    expect(formatRunHarvest({ seen: 3, caught: 1, candy: 0 })).toMatch(/收/);
    expect(formatRunHarvest({ seen: 3, caught: 1, candy: 0 })).not.toMatch(/灵糖/);
    expect(formatRunHarvest({ seen: 3, caught: 1, candy: 10 })).toMatch(/灵糖/);
  });
});
