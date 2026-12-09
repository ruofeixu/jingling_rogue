import { describe, expect, it } from "vitest";
import { emptyAccount } from "@jingling/core";
import {
  selectAchievements,
  selectCodexEntry,
  selectCodexList,
  selectEggs,
  selectGlossary,
  selectSettings,
  selectSlots,
  selectStats,
} from "@jingling/core";
import {
  LOBBY_ACTIONS,
  buildAchievementsModel,
  buildCodexEntryModel,
  buildCodexListModel,
  buildEggsModel,
  buildGlossaryModel,
  buildSettingsModel,
  buildSlotsModel,
  buildStatsModel,
} from "./lobby.ts";

const account = emptyAccount();
const caught = { ...emptyAccount(), codex: ["zao_li"], seenIds: ["zao_li"] };

/** 表驱动：每页给出 builder、screenId 与一个 normal 输入。 */
const PAGES = [
  {
    id: "settings",
    build: (state: "normal" | "loading") =>
      buildSettingsModel({ state, view: selectSettings(account) }),
  },
  {
    id: "codex-list",
    build: (state: "normal" | "loading") =>
      buildCodexListModel({ state, view: selectCodexList(caught) }),
  },
  {
    id: "codex-entry",
    build: (state: "normal" | "loading") =>
      buildCodexEntryModel({ state, view: selectCodexEntry(caught, "zao_li") }),
  },
  {
    id: "eggs",
    build: (state: "normal" | "loading") => buildEggsModel({ state, view: selectEggs(account) }),
  },
  {
    id: "achievements",
    build: (state: "normal" | "loading") =>
      buildAchievementsModel({ state, view: selectAchievements(account) }),
  },
  {
    id: "stats",
    build: (state: "normal" | "loading") =>
      buildStatsModel({ state, view: selectStats(caught, "2026-09-01") }),
  },
  {
    id: "slots",
    build: (state: "normal" | "loading") =>
      buildSlotsModel({ state, view: selectSlots(account, [{ slot: 0, wave: 2, mode: "classic" }]) }),
  },
  {
    id: "glossary",
    build: (state: "normal" | "loading") => buildGlossaryModel({ state, view: selectGlossary() }),
  },
] as const;

describe("lobby screen models", () => {
  it("declares stable namespaced action ids", () => {
    for (const [key, id] of Object.entries(LOBBY_ACTIONS)) {
      expect(id, key).toMatch(/^[a-z-]+\.[a-z-]+$/);
    }
    expect(new Set(Object.values(LOBBY_ACTIONS)).size).toBe(Object.keys(LOBBY_ACTIONS).length);
  });

  for (const page of PAGES) {
    it(`${page.id}: builds a normal model with one primary action`, () => {
      const model = page.build("normal");

      expect(model.screenId).toBe(page.id);
      expect(model.state).toBe("normal");
      expect(model.accessibleName.length).toBeGreaterThan(0);
      expect(model.primaryAction).not.toBeNull();
    });

    it(`${page.id}: disables actions while loading with a reason`, () => {
      const model = page.build("loading");

      expect(model.primaryAction?.enabled).toBe(false);
      expect(model.primaryAction?.disabledReason).toBeTruthy();
    });
  }

  it("codex list reports progress and a non-illustration empty state", () => {
    const empty = buildCodexListModel({ state: "empty", view: selectCodexList(account) });

    expect(empty.state).toBe("empty");
    expect(empty.lines.join("")).toMatch(/./);
    expect(empty.lines.some((l) => l.includes("0"))).toBe(true);
  });

  it("codex entry hides unknown details and explains why", () => {
    const unknown = buildCodexEntryModel({
      state: "locked",
      view: selectCodexEntry(account, "jing_zhu"),
    });

    expect(unknown.state).toBe("locked");
    expect(unknown.reason).toMatch(/./);
    expect(unknown.lines.join("")).not.toContain("jing_zhu");
  });

  it("eggs shows an empty hint when there is no stock", () => {
    const model = buildEggsModel({ state: "empty", view: selectEggs(account) });

    expect(model.lines.join("")).toMatch(/./);
  });

  it("eggs offers a redeem row when the account has a voucher", () => {
    const model = buildEggsModel({ state: "empty", view: selectEggs(account) });
    const redeem = model.secondaryActions.find((a) => a.id.startsWith("eggs.redeem."));

    expect(redeem?.label).toMatch(/兑凡券/);
    expect(redeem?.id).toBe("eggs.redeem.fan");
  });

  it("eggs offers three machines that spend a fan voucher", () => {
    const model = buildEggsModel({ state: "empty", view: selectEggs(account) });
    const machines = model.secondaryActions.filter((a) => a.id.startsWith("eggs.machine."));

    expect(machines.map((a) => a.label)).toEqual(["种族机", "卵术机", "异相机"]);
    expect(machines.every((a) => a.enabled)).toBe(true);

    const broke = {
      ...emptyAccount(),
      vouchers: { fan: 0, shang: 0, te: 0, jin: 0 },
    };
    const locked = buildEggsModel({ state: "empty", view: selectEggs(broke) });
    expect(locked.secondaryActions.filter((a) => a.id.startsWith("eggs.machine.")).every((a) => !a.enabled)).toBe(
      true,
    );
  });

  it("eggs disables hatch until a slot has finished walking", () => {
    const withEggs = {
      ...emptyAccount(),
      eggs: [{ id: "e1", spiritId: "zao_li", tier: "fan" as const, steps: 40 }],
    };
    const model = buildEggsModel({ state: "normal", view: selectEggs(withEggs) });

    expect(model.primaryAction?.enabled).toBe(false);
    expect(model.primaryAction?.disabledReason).toMatch(/孵好/);
    expect(model.secondaryActions[0]?.enabled).toBe(false);
    expect(model.secondaryActions[0]?.label).toMatch(/凡卵/);
    expect(model.secondaryActions[0]?.label).not.toMatch(/\bfan\b/);
  });

  it("stats says there is no history instead of showing zeros only", () => {
    const model = buildStatsModel({ state: "empty", view: selectStats(account, "2026-09-01") });

    expect(model.lines.join("")).toMatch(/./);
  });

  it("stats shows its numbers as panel rows, not as tiny text above an empty box (B5c)", () => {
    const model = buildStatsModel({ state: "normal", view: selectStats(caught, "2026-09-01") });
    const labels = model.secondaryActions.map((a) => a.label);

    expect(labels).toHaveLength(4);
    expect(labels[0]).toMatch(/^见 \d+$/);
    expect(labels[1]).toMatch(/^收 \d+$/);
    expect(labels[2]).toMatch(/^缎 \d+$/);
    expect(labels[3]).toMatch(/^今日最高波 \d+$/);
    // 数字行只是展示，不可点。
    for (const action of model.secondaryActions) {
      expect(action.enabled).toBe(false);
    }
    expect(model.lines.join(" ")).not.toMatch(/见 \d/);
  });

  it("slots exposes five idempotent actions", () => {
    const view = selectSlots(account, [{ slot: 0, wave: 2, mode: "classic" }]);
    const a = buildSlotsModel({ state: "normal", view });
    const b = buildSlotsModel({ state: "normal", view });

    expect(a).toEqual(b);
    const ids = [a.primaryAction, ...a.secondaryActions].map((x) => x?.id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
  });

  it("slots: a broken slot says so and cannot be loaded (B4)", () => {
    const view = selectSlots(account, [{ slot: 2, wave: 0, mode: "", corrupt: true }]);
    const model = buildSlotsModel({ state: "normal", view });
    const row = [model.primaryAction, ...model.secondaryActions].find((a) => a?.id === "slots.load.2");

    expect(row?.label).toBe("槽3 存档损坏");
    expect(row?.enabled).toBe(false);
    expect(row?.disabledReason).toMatch(/读不出/);
  });

  it("slots: explains the autosave rule and labels slot 1 as the current run (B4)", () => {
    const view = selectSlots(account, [{ slot: 0, wave: 4, mode: "classic" }]);
    const model = buildSlotsModel({ state: "normal", view });

    expect(model.primaryAction?.label).toBe("槽1 当前旅途 波4");
    expect(model.lines.join(" ")).toMatch(/每过一波自动存到槽1/);
  });

  it("long lists report pagination instead of silently truncating", () => {
    const model = buildCodexListModel({ state: "normal", view: selectCodexList(caught), pageSize: 6 });

    expect(model.lines.some((l) => /\d+\s*\/\s*\d+/.test(l))).toBe(true);
  });

  it("glossary carries term and explanation pairs", () => {
    const model = buildGlossaryModel({ state: "normal", view: selectGlossary() });

    expect(model.secondaryActions.length).toBeGreaterThan(0);
  });

  it("glossary puts the selected term's explanation in the reason", () => {
    const view = selectGlossary();
    const term = view.terms[0];
    const model = buildGlossaryModel({ state: "normal", view, selectedTerm: term.term });

    expect(model.reason).toBe(term.explain);
    expect(model.primaryAction?.enabled).toBe(false);
  });

  it("the current settings tab is selected, not disabled", () => {
    const model = buildSettingsModel({ state: "normal", view: selectSettings(account) });
    const tabs = model.secondaryActions.filter((a) => a.id.startsWith("settings.tab."));
    const current = tabs.find((a) => a.selected);

    expect(current, "one tab is the current one").toBeTruthy();
    // 当前项看着像坏按钮是这次要修的问题：选中行必须照常可用、无禁用理由。
    expect(current?.enabled).toBe(true);
    expect(current?.disabledReason).toBeNull();
    for (const tab of tabs) {
      if (tab.selected) {
        continue;
      }
      expect(tab.enabled, tab.id).toBe(true);
    }
    // 真正不可用的分组项（比如只用触控的布局）仍然禁用并带原因。
    const controls = buildSettingsModel({ state: "normal", view: selectSettings(account), tab: "controls" });
    const layout = controls.secondaryActions.find((a) => a.id === "settings.toggle.layout");
    expect(layout?.enabled).toBe(false);
    expect(layout?.disabledReason).toMatch(/./);
  });

  it("the selected glossary term is selected, not disabled", () => {
    const view = selectGlossary();
    const term = view.terms[0];
    const model = buildGlossaryModel({ state: "normal", view, selectedTerm: term.term });
    const row = model.secondaryActions.find((a) => a.id === `glossary.open-term.${term.term}`);

    expect(row?.selected).toBe(true);
    expect(row?.enabled).toBe(true);
    expect(row?.disabledReason).toBeNull();
  });

  it("the selected achievement row is selected, not disabled", () => {
    const view = selectAchievements(account);
    const row = view.rows[0];
    const model = buildAchievementsModel({ state: "normal", view, selectedId: row.id, pageSize: 6 });
    const hit = model.secondaryActions.find((a) => a.id === `achievements.claim.${row.id}`);

    expect(hit?.selected).toBe(true);
    expect(hit?.enabled).toBe(true);
    expect(hit?.disabledReason).toBeNull();
    // 没达成、也没选中的行仍然是禁用，带原因（真正的禁用没被一起放开）。
    const unearned = view.rows.find((r) => r.id !== row.id && !r.earned);
    if (unearned) {
      const rest = model.secondaryActions.find((a) => a.id === `achievements.claim.${unearned.id}`);
      expect(rest?.selected).toBe(false);
      if (rest?.enabled === false) {
        expect(rest.disabledReason).toMatch(/./);
      }
    }
  });

  it("glossary and codex can turn the page", () => {
    const glossary = buildGlossaryModel({ state: "normal", view: selectGlossary(), pageSize: 6, page: 0 });
    const codex = buildCodexListModel({ state: "normal", view: selectCodexList(account), pageSize: 6, page: 0 });

    expect(glossary.secondaryActions.some((a) => a.id === "glossary.page.next")).toBe(true);
    expect(codex.secondaryActions.some((a) => a.id === "codex-list.page.next")).toBe(true);
    expect(codex.lines.join(" ")).toMatch(/第 1 \/ \d+ 页/);
  });

  it("achievements inspect a selected row instead of claiming it", () => {
    const view = selectAchievements(account);
    const row = view.rows[0];
    const model = buildAchievementsModel({
      state: "normal",
      view,
      selectedId: row.id,
      pageSize: 6,
    });

    expect(model.primaryAction?.enabled).toBe(false);
    expect(model.reason).toMatch(/尚未达成|已经记下/);
  });

  it("rejects error and locked without a reason", () => {
    expect(() =>
      buildStatsModel({ state: "error", view: selectStats(account, "2026-09-01") }),
    ).toThrow(/reason/);
  });
});

describe('B5c copy: nothing English or internal leaks into the lobby pages', () => {
  it('settings groups are named in Chinese, not by their ids', () => {
    const model = buildSettingsModel({ state: 'normal', view: selectSettings(account) });
    const labels = model.secondaryActions.map((a) => a.label);

    expect(labels.slice(0, 5)).toEqual(['通用', '显示', '声音', '玩法', '操作']);
    expect(labels[5]).toMatch(/跳过已见/);
    for (const label of labels) {
      expect(label, label).not.toMatch(/[a-z]/i);
    }
    // 动作 id 仍用内部名，只有显示的字是中文。
    expect(model.secondaryActions[0].id).toBe('settings.tab.general');
  });

  it('settings rows toggle the current group instead of only listing tab names', () => {
    const model = buildSettingsModel({ state: 'normal', view: selectSettings(account), tab: 'display' });
    const labels = model.secondaryActions.map((a) => a.label);

    expect(labels).toContain('金钱 开');
    expect(labels).toContain('伤害数字 开');
    expect(labels).toContain('少动效 关');
    expect(model.secondaryActions.find((a) => a.id === 'settings.tab.display')?.selected).toBe(true);
    // 当前分组是选中，不是禁用：看着不像坏按钮，点一下仍是重选。
    expect(model.secondaryActions.find((a) => a.id === 'settings.tab.display')?.enabled).toBe(true);
  });

  it('settings that have no shipping effect stay visible but disabled', () => {
    const general = buildSettingsModel({ state: 'normal', view: selectSettings(account), tab: 'general' });
    const audio = buildSettingsModel({ state: 'normal', view: selectSettings(account), tab: 'audio' });
    const controls = buildSettingsModel({ state: 'normal', view: selectSettings(account), tab: 'controls' });

    expect(general.secondaryActions.find((a) => a.id === 'settings.toggle.skipSeenDialog')?.enabled).toBe(false);
    expect(audio.secondaryActions.find((a) => a.id === 'settings.toggle.music')?.enabled).toBe(false);
    expect(audio.secondaryActions.find((a) => a.id === 'settings.toggle.sfx')?.enabled).toBe(false);
    expect(controls.secondaryActions.find((a) => a.id === 'settings.toggle.layout')?.enabled).toBe(false);
  });

  it('unseen spirits show a numbered silhouette instead of eight identical rows', () => {
    const model = buildCodexListModel({ state: 'normal', view: selectCodexList(account), pageSize: 8 });
    const labels = model.secondaryActions.map((a) => a.label);

    expect(new Set(labels).size).toBe(labels.length);
    expect(labels[0]).toBe('？？？ 第1号');
    expect(labels[1]).toBe('？？？ 第2号');
  });

  it('seen spirits keep their real name', () => {
    const model = buildCodexListModel({ state: 'normal', view: selectCodexList(caught), pageSize: 240 });
    const zao = model.secondaryActions.find((a) => a.id.endsWith('.zao_li'));

    expect(zao?.label).toBe('灶狸');
  });

  it('slots page note is short enough to fit one phone line each', () => {
    const view = selectSlots(account, [{ slot: 0, wave: 2, mode: 'classic' }]);
    const model = buildSlotsModel({ state: 'normal', view });

    for (const line of model.lines) {
      expect(Array.from(line).length, line).toBeLessThanOrEqual(16);
    }
    expect(model.lines.join('')).toMatch(/自动存/);
  });

  it('empty codex does not repeat the progress line inside the hint (B5c)', () => {
    const model = buildCodexListModel({ state: 'empty', view: selectCodexList(account), pageSize: 8 });

    const text = [model.reason ?? '', ...model.lines].join(' ');
    expect(text.match(/进度/g)?.length ?? 0).toBe(1);
  });

  it('empty achievements header does not repeat progress or clip (B5c)', () => {
    const model = buildAchievementsModel({ state: 'empty', view: selectAchievements(account), pageSize: 8 });
    const header = model.lines.join(' • ');

    expect(header.match(/进度/g)?.length ?? 0).toBe(1);
    expect(Array.from(header).length).toBeLessThanOrEqual(40);
  });
});
