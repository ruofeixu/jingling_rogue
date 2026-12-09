import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const APP = resolve(REPO, "assets/scripts/app");
const PRES = resolve(REPO, "packages/presentation/src");

function read(path: string): string {
  return readFileSync(path, "utf8");
}

const LIST = read(resolve(APP, "ui/ListView.ts"));
const BUTTON = read(resolve(APP, "ui/Button.ts"));
const LOBBY = read(resolve(APP, "screens/LobbyScreen.ts"));
const SHELL = read(resolve(APP, "AppShell.ts"));
const TOKENS = read(resolve(PRES, "tokens.ts"));

/** 项 3：产品列表的五态要看得见，而不是只换一行小字。 */
describe("product list states (research §5 item 3)", () => {
  it("renders every state from ScreenModel, not only a caption line", () => {
    expect(LIST).toContain("ScreenModel");
    expect(LIST).toContain("model.state");
    expect(LIST).toContain("ScreenState");
    for (const word of ["载入中", "出错", "未解锁"]) {
      expect(LIST, word).toContain(word);
    }
    // empty 的“空”单独存在（避免匹配到注释里的空字符串）。
    expect(LIST).toMatch(/empty:\s*"空"/);
  });

  it("draws the state card with tokens and a stamp, not a copied gallery layout", () => {
    expect(LIST).toContain("makePanel");
    expect(LIST).toContain("COLOR.accent");
    expect(LIST).toContain("COLOR.ink");
    expect(LIST).toContain("TYPE.body");
    expect(LIST).toContain("TYPE.caption");
    // 陈列页那套五格排法是它自己的事，产品页不复用。
    expect(LIST.includes("GalleryView")).toBe(false);
    expect(LIST.includes("STATE_IDS")).toBe(false);
  });

  it("keeps the shared shell free of per-page business logic", () => {
    for (const forbidden of ["codex", "eggs", "slots", "achievements", "glossary", "settings"]) {
      expect(LIST.includes(forbidden), `ListView mentions ${forbidden}`).toBe(false);
    }
    expect(LIST.includes("jinglingCore")).toBe(false);
  });

  it("wires product lists through the shared shell with a state model", () => {
    expect(LOBBY).toContain("ListView");
    expect(LOBBY).toContain("ScreenModel");
    // 每页都把自己的 ScreenModel 交给同一个列表壳；壳层按页面 id 生成模型。
    for (const page of [
      "codex-list",
      "eggs",
      "achievements",
      "stats",
      "slots",
      "settings",
      "glossary",
    ]) {
      expect(SHELL.includes(page), `shell route ${page}`).toBe(true);
    }
    expect(SHELL).toContain("this.page().lobby.mount");
  });
});

/** 项 4：说明字号抬到 28，副文案两行，禁用原因不缩字。 */
describe("list typography (research §5 item 4)", () => {
  it("raises the caption toward 28–32 and keeps the scale monotonic", () => {
    expect(TOKENS).toMatch(/caption:\s*28/);
    expect(TOKENS).toMatch(/body:\s*32/);
  });

  it("splits the list subcopy into two explicit lines with estimated heights", () => {
    expect(LIST).toContain("splitSubcopy");
    expect(LIST).toContain("estimateTextLines");
    expect(LIST).toContain("capLine");
  });

  it("never shrinks a disabled reason into one unreadable line", () => {
    expect(BUTTON).not.toContain("Overflow.SHRINK");
    expect(BUTTON).toContain("Overflow.RESIZE_HEIGHT");
    expect(BUTTON).toContain("enableWrapText");
    expect(BUTTON).toContain("TYPE.caption");
  });

  it("keeps the 60/90 ms press timing and the 44 px hit area", () => {
    expect(BUTTON).toMatch(/0\.06/);
    expect(BUTTON).toMatch(/0\.09/);
    expect(BUTTON).toContain("assertHitArea");
  });
});

/** 项 9：点一下不能静默，要有 已选中 / 已变更 / 已保存。 */
describe("lobby and settings tap feedback (research §5 item 9)", () => {
  it("shows a feedback line in the list shell", () => {
    expect(LIST).toContain("feedback");
    expect(LIST).toContain('tone: "accent"');
    expect(LOBBY).toContain("feedback");
    expect(LOBBY).toMatch(/feedback:\s*opts\.feedback/);
  });

  it("writes 已选中 on selection and 已变更 / 已保存 on settings changes", () => {
    expect(SHELL).toContain("已选中");
    expect(SHELL).toContain("已变更");
    expect(SHELL).toContain("已保存");
    expect(SHELL).toContain("setFeedback");
    expect(SHELL).toMatch(/feedback:\s*this\.feedback/);
  });

  it("clears the feedback when the page changes", () => {
    expect(SHELL).toContain("feedbackScreen");
    expect(SHELL).toMatch(/this\.feedback = null/);
  });

  it("auto-clears the feedback after about 1.2s without leaving a timer behind", () => {
    expect(SHELL).toMatch(/FEEDBACK_SECONDS\s*=\s*1\.2/);
    expect(SHELL).toContain("scheduleOnce");
    // 到点自己 unschedule，卸载 / 换页不留悬空回调；不用 setInterval（没有办法跟着节点销毁）。
    expect(SHELL).toContain("unschedule(");
    expect(SHELL.includes("setInterval")).toBe(false);
    expect(SHELL).toMatch(/this\.feedbackTimer = null/);
  });
});

/** 项 1：列表里"当前项"是选中，不是坏了。 */
describe("selected rows (research feedback item 1)", () => {
  it("draws a selected row with an accent border at full opacity", () => {
    expect(BUTTON).toContain("opts.action.selected");
    expect(BUTTON).toContain("COLOR.accent");
    expect(BUTTON).toMatch(/SELECTED_BORDER/);
    // 只有真禁用才降不透明度；选中行不能被一起压暗。
    expect(BUTTON).toMatch(/if \(!opts\.action\.enabled\) {\s*\n\s*node\.addComponent\(UIOpacity\)\.opacity = 140;/);
    // 选中行照常接点击（列表壳只按 enabled 决定要不要下发）。
    expect(LIST).toContain("action.enabled && opts.onAction");
  });

  it("no longer explains the current row with 当前项 / 当前词条 / 当前条目", () => {
    const lobby = readFileSync(resolve(PRES, "screens/lobby.ts"), "utf8");
    for (const text of ["当前项", "当前词条", "当前条目"]) {
      expect(lobby.includes(text), `lobby still disables the current row as ${text}`).toBe(false);
    }
    expect(lobby).toContain("selected: true");
  });
});
