import { Canvas, Component, Layers, Node, ResolutionPolicy, UITransform, Widget, director, screen, sys, view, _decorator } from "cc";
import {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  DIAGNOSTICS_SCREEN_ID,
  SCREEN_MANIFEST,
  buildDiagnosticsModel,
  buildModeModel,
  buildTitleModel,
  buildViewport,
  contentCenterOffset,
  buildResponsiveFrame,
  backActionFor,
  backButtonLayout,
  buildAchievementsModel,
  buildCodexEntryModel,
  buildCodexListModel,
  buildEggsModel,
  buildGlossaryModel,
  buildSettingsModel,
  settingsTabName,
  buildBattleModel,
  buildOverlayModel,
  buildTypeChartModel,
  preferOverlayId,
  buildOutcomeModel,
  buildProgressModel,
  closeOverlay,
  emptyOverlayStack,
  openOverlay,
  buildSlotsModel,
  buildStarterModel,
  buildStatsModel,
  resolveAction,
  routeAfterCommand,
  selectRenderer,
  withRenderer,
  type RendererKind,
  type ScreenManifest,
  type ScreenModel,
  type Viewport,
} from "../vendor/jinglingPresentation";
import { PageRenderers } from "./PageRenderers";
import { resetPortraitBundle } from "../ui/portrait";
import { makeBackdrop } from "./ui/Backdrop";
import { UI_SKIN_READY_EVENT } from "./ui/skin-event.ts";
import { playHandscroll, stopHandscroll } from "./ui/InkScroll";
import { setInkFxReduceMotion } from "./ui/InkSplash";
import { makeButton } from "./ui/Button";
import {
  emptyAccount,
  selectAchievements,
  selectBattle,
  selectBattleOverlays,
  selectRunProgress,
  selectOutcome,
  selectCodexEntry,
  selectCodexList,
  selectEggs,
  selectGlossary,
  selectSettings,
  selectSlots,
  selectStarter,
  selectStats,
  selectTypeChart,
  utcDateStamp,
  type AccountProgress,
  type BattleView,
  type BattleOverlaysView,
  type RunProgressView,
  type OutcomeView,
  type SlotSummary,
} from "../vendor/jinglingCore";

const { ccclass } = _decorator;

/** 陈列路由是壳层保留 id，与产品矩阵无关；U2 用它检查基础组件。 */
export const GALLERY_ROUTE_ID = "gallery";

/** 大厅反馈（已选中 / 已变更 / 已保存）在屏幕上停留的秒数，到点自己收掉。 */
const FEEDBACK_SECONDS = 1.2;

/** 路由 → 背景贴图名。战斗/弹层用战场，局内推进用室内，其余用大厅。 */
const BATTLE_BG: ReadonlySet<string> = new Set([
  "battle", "arts", "switch", "party", "bag", "target", "catch",
]);
const INDOOR_BG: ReadonlySet<string> = new Set([
  "shop", "omen", "summary", "map",
  // 大厅类页面和模式页：室内背景中间更空，插画不会穿过按钮区。
  "settings", "codex-list", "codex-entry", "eggs", "achievements", "stats", "slots", "glossary", "mode",
]);
function backdropSkinFor(routeId: string): string {
  if (BATTLE_BG.has(routeId)) return "bg_battle";
  if (INDOOR_BG.has(routeId)) return "bg_indoor";
  return "bg_lobby";
}

/**
 * 真实回合驱动的结构化句柄（U12）。壳层只依赖这组方法，不 import core 的 RunController 类，
 * 从而保持"壳层不含玩法"的契约；具体实现由宿主（Boot/接线层）注入。
 */
export interface RunControllerLike {
  /** 读档等要读存储的命令返回 Promise；壳层等它完成再路由。 */
  execute(command: string, payload: Readonly<Record<string, string>>): void | Promise<void>;
  battleView(): BattleView | null;
  overlaysView(): BattleOverlaysView;
  progressView(kind: "summary" | "shop" | "omen" | "map"): RunProgressView;
  outcomeView(kind: "defeat" | "victory" | "hatch"): OutcomeView;
  phase?(): string;
  /** 活动战斗在等什么（command / switch / target / over）；路由据此进目标或换位页。 */
  waitingFor?(): string | null;
  /** 当前账号与存档槽摘要；进大厅类页面前拉一次，大厅页只读。 */
  account?(): AccountProgress;
  slots?(): Promise<SlotSummary[]>;
}

/** 没有战斗时的占位投影，只用于 battle 页 empty 态。 */
const EMPTY_PLATE = { id: "", name: "—", level: 0, hp: 0, maxHp: 0, down: false, ailment: null, affinities: [] as const, rule: "", match: "neutral" as const };
const OVERLAY_KINDS: ReadonlySet<string> = new Set(["arts", "switch", "party", "bag", "target", "catch"]);
/** 战斗中就地显示在战斗画面上的选择面板，不切整页。 */
const BATTLE_PANELS: ReadonlySet<string> = new Set(["arts", "switch", "party", "bag", "target", "catch"]);
const OUTCOME_KINDS: ReadonlySet<string> = new Set(["defeat", "victory", "hatch"]);
const EMPTY_OUTCOME: OutcomeView = {
  won: false, wave: 0, gold: 0, details: [], committed: false, hatched: [], art: "ready",
};

const PROGRESS_KINDS: ReadonlySet<string> = new Set(["summary", "shop", "omen", "map"]);
/** 读账号或槽位的页面：进入前从 driver 刷新。 */
const LOBBY_DATA_SCREENS: ReadonlySet<string> = new Set([
  "title", "starter", "settings", "codex-list", "codex-entry", "eggs", "achievements", "stats", "slots",
]);
const EMPTY_PROGRESS: RunProgressView = {
  gold: 0, wave: 0, deltas: [], offers: [], shop: [], omens: [], nodes: [], canOpenOmen: false, rerollCost: 0,
};
const PROGRESS_ITEMS: Record<string, (v: RunProgressView) => readonly unknown[]> = {
  summary: (v) => [...v.deltas, ...v.offers, ...v.shop],
  shop: (v) => v.shop,
  omen: (v) => v.omens,
  map: (v) => v.nodes,
};

const EMPTY_OVERLAYS: BattleOverlaysView = {
  arts: [], switchTargets: [], party: [], bag: [], targets: [], seals: [],
};
const OVERLAY_ITEMS: Record<string, (v: BattleOverlaysView) => readonly unknown[]> = {
  arts: (v) => v.arts,
  switch: (v) => v.switchTargets,
  party: (v) => v.party,
  bag: (v) => v.bag,
  target: (v) => v.targets,
  catch: (v) => v.seals,
};

const EMPTY_BATTLE_VIEW: BattleView = {
  wave: 0,
  gold: 0,
  realmId: "",
  ally: EMPTY_PLATE,
  foe: EMPTY_PLATE,
  partySize: 0,
  items: [],
  commands: [
    { id: "art", label: "出招", lockedReason: "没有进行中的战斗" },
    { id: "party", label: "队伍", lockedReason: "没有进行中的战斗" },
    { id: "bag", label: "用药", lockedReason: "没有进行中的战斗" },
    { id: "flee", label: "离开", lockedReason: "没有进行中的战斗" },
  ],
  log: "",
};

function stepPage(page: number, dir: string | undefined): number {
  if (dir === "next") {
    return page + 1;
  }
  if (dir === "prev" && page > 0) {
    return page - 1;
  }
  return page;
}

/**
 * 组合根。职责边界见 docs/adr/0001-ui-presentation-shell.md：
 * 只管 manifest、页面宿主、viewport、安全区与新旧 renderer 选择。
 * 不含页面坐标，不做玩法判断，不持有玩法状态。
 *
 * 产品入口由 Boot.launchProductShell 挂入，从 title 开始。
 * 诊断页仍是未接管时的默认路由。LEGACY_BOOT 打开时，旧绘制由 Boot 自己负责。
 */
@ccclass("AppShell")
export class AppShell extends Component {
  private manifest: ScreenManifest = SCREEN_MANIFEST;
  private globalLegacyFallback = false;
  private viewport: Viewport = buildViewport({ width: DESIGN_WIDTH, height: DESIGN_HEIGHT });

  /** 当前挂载的 renderer 与其宿主节点；同一时刻只允许一个。 */
  private mountedRenderer: RendererKind | null = null;
  /** 这次挂载前已经在战斗系页面（战斗/术/换位/队伍/囊…）里；用来跳过整页淡入。 */
  private cameFromBattle = false;
  /** 上一次挂载的页 id；换页判断的唯一依据。 */
  private lastMountedRoute: string | null = null;
  private host: Node | null = null;
  private routeId: string = DIAGNOSTICS_SCREEN_ID;
  private model: ScreenModel | null = null;
  /**
   * 两套页面渲染器（A/B）。画卷换页时旧页留在旧池里继续画，新页用另一套池挂上去，
   * 滑完才卸载旧池；同页重挂仍用同一套，战斗的血条缓降记忆不会丢。
   */
  private readonly pages: readonly [PageRenderers, PageRenderers] = [
    new PageRenderers(),
    new PageRenderers(),
  ];
  private activePage = 0;
  /** 正在播的画卷换页：旧页节点 + 它属于哪套池 + 接缝墨边。 */
  private handscroll: { host: Node; page: number; seam: Node | null } | null = null;
  private outcomeView: OutcomeView | null = null;
  private outcomeSkipped = false;

  /**
   * 宿主上报当前页的状态覆写。真实用途：存档网络失败、立绘载入中、
   * 内容被规则锁住。传 null 恢复由数据推导的默认状态。
   */
  setScreenState(state: string | null, reason?: string): void {
    this.stateOverride = state;
    this.stateReason = reason ?? null;
    if (this.routeId) {
      this.route(this.routeId);
    }
  }

  private stateOverride: string | null = null;
  private stateReason: string | null = null;

  /** 把推导出的状态与覆写合并。 */
  private resolveState(derived: string): string {
    return this.stateOverride ?? derived;
  }

  private resolveReason(): string | undefined {
    const state = this.stateOverride;
    if (state === "error" || state === "locked") {
      return this.stateReason ?? "暂时不可用";
    }
    return undefined;
  }

  /**
   * 覆写为 empty 时给出兜底提示；否则用页面自带的 hint。
   * 纯导航页（如 title/mode）本没有"空"的概念，被外部覆写成 empty 时
   * 也必须给玩家一句可理解的下一步，这是矩阵门要求每个组合都可用的落地方式。
   */
  private resolveEmptyHint(fallback: string): string | undefined {
    if (this.stateOverride === "empty") {
      return fallback;
    }
    return undefined;
  }

  setOutcomeView(view: OutcomeView | null, skipped?: boolean): void {
    this.outcomeView = view;
    this.outcomeSkipped = skipped === true;
    if (OUTCOME_KINDS.has(this.routeId)) {
      this.route(this.routeId);
    }
  }

  /**
   * 真实回合驱动句柄（U12）。结构化接口，壳层不 import core 的 RunController 类，
   * 只持有它的 execute + 视图投影方法；玩法仍全在 core。
   */
  private runController: RunControllerLike | null = null;

  setRunController(controller: RunControllerLike | null): void {
    this.runController = controller;
    this.refreshFromController();
  }

  /** 从 controller 拉取最新视图到壳层字段，供各页重投影。 */
  private refreshFromController(): void {
    const c = this.runController;
    if (!c) {
      return;
    }
    this.battleView = c.battleView();
    this.overlayView = c.overlaysView();
    const progressKind = (["summary", "shop", "omen", "map"] as const).find((id) => id === this.routeId) ?? "summary";
    this.progressView = c.progressView(progressKind);
    const outcomeKind = this.routeId === "defeat" ? "defeat" : this.routeId === "hatch" ? "hatch" : "victory";
    this.outcomeView = c.outcomeView(outcomeKind);
  }

  private progressView: RunProgressView | null = null;

  setProgressView(view: RunProgressView | null): void {
    this.progressView = view;
    if (PROGRESS_KINDS.has(this.routeId)) {
      this.route(this.routeId);
    }
  }
  /** 弹层栈与其数据源；焦点恢复目标由栈给出。 */
  private overlayStack = emptyOverlayStack();
  private overlayView: BattleOverlaysView | null = null;
  private overlaySelectedId: string | null = null;
  private focusActionId: string | null = null;

  setOverlayView(view: BattleOverlaysView | null): void {
    this.overlayView = view;
    if (OVERLAY_KINDS.has(this.routeId)) {
      this.route(this.routeId);
    }
  }

  /** 打开弹层：记录触发控件，关闭后焦点回到它。 */
  openOverlayRoute(screenId: string, triggerActionId: string): void {
    this.overlayStack = openOverlay(this.overlayStack, {
      screenId: screenId as "arts",
      triggerActionId,
    });
    this.overlaySelectedId = null;
    this.route(screenId);
  }

  closeOverlayRoute(): void {
    const result = closeOverlay(this.overlayStack);
    this.overlayStack = result.stack;
    this.focusActionId = result.focusActionId;
    const top = this.overlayStack.layers[this.overlayStack.layers.length - 1];
    this.route(top ? top.screenId : "battle");
  }

  currentFocusActionId(): string | null {
    return this.focusActionId;
  }

  overlayDepth(): number {
    return this.overlayStack.layers.length;
  }
  /** 战斗视图由宿主注入（战斗状态归 core，壳层只拿只读投影）。 */
  private battleView: BattleView | null = null;

  setBattleView(view: BattleView | null): void {
    this.battleView = view;
    if (this.routeId === "battle") {
      this.route(this.routeId);
    }
  }
  /** 起始选择的瞬时 UI 状态：选中项与立绘资源状态，属于壳层。 */
  private starterSelectedId: string | null = null;
  private pendingMode: string | null = null;
  private starterArt: "ready" | "loading" | "error" = "ready";

  /** 立绘分包失败时切到错误态并重挂一次。已是错误态就停，避免每张卡都重挂。 */
  private noteStarterArtFailed(): void {
    if (this.routeId !== "starter" || this.starterArt === "error") {
      return;
    }
    this.starterArt = "error";
    this.route("starter");
  }

  /**
   * 账号快照与存档摘要由宿主注入（U4 起改由 core selector 投影）。
   * 壳层只拥有瞬时 UI 状态，不拥有玩法状态。
   */
  private account: AccountProgress = emptyAccount();
  private savedSlots: SlotSummary[] = [];
  private settingsTab = "general";
  private glossaryTerm: string | null = null;
  private glossaryPage = 0;
  private achievementId: string | null = null;
  private achievementPage = 0;
  private codexId: string | null = null;
  private codexPage = 0;

  setAccount(account: AccountProgress, savedSlots: SlotSummary[] = []): void {
    this.account = account;
    this.savedSlots = savedSlots;
    this.syncReduceMotion();
    this.route(this.routeId);
  }

  /** 八个大厅页共用一条构造路径：selector 视图 → ScreenModel。 */
  private buildLobbyModel(screenId: string): ScreenModel | null {
    const today = utcDateStamp();
    switch (screenId) {
      case "settings":
        return buildSettingsModel({
          state: this.resolveState("normal") as "normal",
          reason: this.resolveReason(),
          view: selectSettings(this.account),
          tab: this.settingsTab,
        });
      case "codex-list": {
        const view = selectCodexList(this.account);
        return buildCodexListModel({
          state: this.resolveState(view.isEmpty ? "empty" : "normal") as "normal",
          reason: this.resolveReason(),
          view,
          pageSize: 6,
          page: this.codexPage,
        });
      }
      case "codex-entry": {
        const list = selectCodexList(this.account);
        const id = this.codexId ?? list.rows[0]?.id;
        if (!id) {
          return null;
        }
        const view = selectCodexEntry(this.account, id);
        return buildCodexEntryModel({
          state: this.resolveState(view.status === "unknown" ? "locked" : "normal") as "normal",
          view,
          reason: this.resolveReason() ?? view.lockedReason ?? undefined,
        });
      }
      case "eggs": {
        const view = selectEggs(this.account);
        return buildEggsModel({
          state: this.resolveState(view.isEmpty ? "empty" : "normal") as "normal",
          reason: this.resolveReason(),
          view,
        });
      }
      case "achievements": {
        const view = selectAchievements(this.account);
        return buildAchievementsModel({
          state: this.resolveState(view.isEmpty ? "empty" : "normal") as "normal",
          reason: this.resolveReason(),
          view,
          selectedId: this.achievementId,
          pageSize: 6,
          page: this.achievementPage,
        });
      }
      case "stats": {
        const view = selectStats(this.account, today);
        return buildStatsModel({
          state: this.resolveState(view.hasHistory ? "normal" : "empty") as "normal",
          reason: this.resolveReason(),
          view,
        });
      }
      case "slots": {
        const view = selectSlots(this.account, this.savedSlots);
        return buildSlotsModel({
          state: this.resolveState(view.isEmpty ? "empty" : "normal") as "normal",
          reason: this.resolveReason(),
          view,
        });
      }
      case "glossary":
        return buildGlossaryModel({
          state: this.resolveState("normal") as "normal",
          reason: this.resolveReason(),
          view: selectGlossary(),
          pageSize: 6,
          page: this.glossaryPage,
          selectedTerm: this.glossaryTerm,
        });
      default:
        return null;
    }
  }

  /**
   * 产品文案与模式列表由宿主注入，壳层只透传给 presentation。
   * U3 阶段先用与旧大厅一致的常量，U4 起改由 core 只读 selector 提供。
   */
  private copy = {
    title: "契灵志怪",
    subtitle: "精怪肉鸽",
    titleHint: "点「新的旅途」。第一次选短征，二十波就能打完。",
    modeHint: "红色的「短征」是第一局。打完二十波就结束。",
    modes: [
      { id: "sprint", label: "短征 · 先玩这个" },
      { id: "classic", label: "经典 · 打完整局" },
      { id: "daily", label: "今日试炼 · 每天一局" },
      { id: "endless", label: "无尽长夜 · 打到倒下" },
      { id: "challenge", label: "苛令 · 规则更狠" },
    ] as { id: string; label: string; lockedReason?: string }[],
  };

  setCopy(next: Partial<typeof this.copy>): void {
    this.copy = { ...this.copy, ...next };
    this.route(this.routeId);
  }

  /** renderer 只回传 action id；这里解析成意图后再决定路由或命令。 */
  private dispatch(actionId: string): void {
    let intent;
    try {
      intent = resolveAction(actionId);
    } catch (error) {
      console.warn("[AppShell] unknown action", actionId, error);
      return;
    }
    if (intent.kind === "route") {
      this.route(intent.to);
      return;
    }
    if (this.applyLobbyUi(intent.command, intent.payload, actionId)) {
      return;
    }
    // command 意图：接真实回合驱动。有 controller 就执行并重投影；否则退回演示日志。
    if (intent.command === "starter.retry-art") {
      this.starterArt = "ready";
      resetPortraitBundle();
      this.route("starter");
      return;
    }
    if (intent.command === "starter.pick" && intent.payload.id) {
      this.starterSelectedId = intent.payload.id;
    }
    if (intent.command === "select-mode" && intent.payload.mode) {
      this.pendingMode = intent.payload.mode;
    }
    // 弹层里点某一行只是"选中"：记下来，主按钮据此变为可用。
    const overlayHere = OVERLAY_KINDS.has(this.routeId);
    const picksRow = overlayHere && !intent.command.endsWith(".confirm") && !!intent.payload.id;
    if (picksRow) {
      this.overlaySelectedId = intent.payload.id;
    }
    if (this.runController) {
      const payload = {
        ...(overlayHere && intent.command.endsWith(".confirm") && this.overlaySelectedId
          ? { id: this.overlaySelectedId }
          : {}),
        ...intent.payload,
        ...(intent.command === "starter.confirm"
          ? {
              ...(this.pendingMode ? { mode: this.pendingMode } : {}),
              ...(this.starterSelectedId ? { starterId: this.starterSelectedId } : {}),
            }
          : {}),
      };
      const done = this.runController.execute(intent.command, payload);
      if (done instanceof Promise) {
        // 读档：等存储读完再路由；失败留在原页。
        void done.then(
          () => this.afterCommand(intent.command),
          (error) => console.warn("[AppShell] command failed", intent.command, error),
        );
        return;
      }
      this.afterCommand(intent.command);
      return;
    }
    console.log("[AppShell] command", intent.command, JSON.stringify(intent.payload));
  }

  /** 刚点的这一下要有回声：已选中 / 已变更 / 已保存。文字由列表壳显示，壳层只管写。 */
  private feedback: string | null = null;
  private feedbackScreen: string | null = null;
  /** 还在跑的自清计时器；换页、卸载、再点一次都要收掉，不能留到卸载之后。 */
  private feedbackTimer: (() => void) | null = null;

  private setFeedback(screenId: string, text: string): void {
    this.feedback = text;
    this.feedbackScreen = screenId;
    this.clearFeedbackTimer();
    // 一句话自己收掉：约 1.2 秒后若还停在这一页就清空并重挂，不留一句过时的"已选中"。
    const fire = (): void => {
      this.feedbackTimer = null;
      if (this.feedbackScreen !== screenId) {
        return;
      }
      this.feedback = null;
      this.feedbackScreen = null;
      if (this.routeId === screenId) {
        this.route(screenId);
      }
    };
    this.feedbackTimer = fire;
    this.scheduleOnce(fire, FEEDBACK_SECONDS);
  }

  private clearFeedbackTimer(): void {
    if (!this.feedbackTimer) {
      return;
    }
    this.unschedule(this.feedbackTimer);
    this.feedbackTimer = null;
  }

  /** 当前页里某个 action id 的中文标签；找不到就退回动作参数。 */
  private actionLabel(actionId: string | null | undefined, fallback: string): string {
    const model = this.model;
    if (model && actionId) {
      const hit = [model.primaryAction, ...model.secondaryActions].find((row) => row?.id === actionId);
      if (hit) {
        return hit.label;
      }
    }
    return fallback;
  }

  /** 大厅里只改瞬时 UI 的动作：分组、词条、契录详情、翻页。不进 core。 */
  private applyLobbyUi(
    command: string,
    payload: Readonly<Record<string, string>>,
    actionId?: string,
  ): boolean {
    if (command === "settings.select-tab") {
      if (payload.tab) {
        this.settingsTab = payload.tab;
        this.setFeedback("settings", `已选中 ${settingsTabName(payload.tab)}`);
      }
      this.route("settings");
      return true;
    }
    if (command === "glossary.open-term") {
      if (payload.arg) {
        this.glossaryTerm = payload.arg;
        this.setFeedback("glossary", `已选中 ${this.actionLabel(actionId, payload.arg)}`);
      }
      this.route("glossary");
      return true;
    }
    if (command === "glossary.page") {
      this.glossaryPage = stepPage(this.glossaryPage, payload.arg);
      this.route("glossary");
      return true;
    }
    if (command === "achievements.claim") {
      if (payload.arg) {
        this.achievementId = payload.arg;
        this.setFeedback("achievements", `已选中 ${this.actionLabel(actionId, payload.arg)}`);
      }
      this.route("achievements");
      return true;
    }
    if (command === "achievements.page") {
      this.achievementPage = stepPage(this.achievementPage, payload.arg);
      this.route("achievements");
      return true;
    }
    if (command === "codex-list.open-entry") {
      if (payload.arg) {
        this.codexId = payload.arg;
        this.setFeedback("codex-entry", `已选中 ${this.actionLabel(actionId, payload.arg)}`);
      }
      this.route("codex-entry");
      return true;
    }
    if (command === "codex-list.page") {
      this.codexPage = stepPage(this.codexPage, payload.arg);
      this.route("codex-list");
      return true;
    }
    if (command === "codex-entry.back") {
      this.route("codex-list");
      return true;
    }
    if (command === "stats.refresh") {
      this.setFeedback("stats", "已刷新");
      this.route("stats");
      return true;
    }
    return false;
  }

  /** 命令落地后：按相位决定下一页，重投影，挂载。 */
  private afterCommand(command: string): void {
    if (!this.runController) {
      return;
    }
    // 设置页点了就要看得见：切换写「已变更」，保存写「已保存」。
    if (command === "settings.toggle") {
      this.setFeedback("settings", "已变更");
    } else if (command === "settings.save") {
      this.setFeedback("settings", "已保存");
    }
    const next = routeAfterCommand({
      command,
      phase: this.runController.phase?.() ?? "",
      current: this.routeId,
      waitingFor: this.runController.waitingFor?.() ?? null,
    });
    if (next !== this.routeId) {
      this.overlaySelectedId = null;
    }
    this.routeId = next;
    this.refreshFromController();
    if (this.overlaySelectedId === null && next in OVERLAY_ITEMS) {
      const rows = OVERLAY_ITEMS[next]?.(this.runController.overlaysView()) ?? [];
      this.overlaySelectedId = preferOverlayId(
        rows as readonly { id: string; detail: string; lockedReason: string | null }[],
      );
    }
    this.route(next);
  }
  /** 文本缩放是壳层瞬时状态；减少动效跟账号设置走，陈列页仍可临时覆盖。 */
  private textScale = 1;
  private reduceMotion = false;

  private syncReduceMotion(): void {
    this.reduceMotion = this.account.settings.display.reduceMotion === true;
    setInkFxReduceMotion(this.reduceMotion);
  }

  /** 供陈列页演示：文本缩放到 200%、开关减少动效。 */
  setDisplayPreferences(prefs: { textScale?: number; reduceMotion?: boolean }): void {
    if (typeof prefs.textScale === "number" && prefs.textScale > 0) {
      this.textScale = prefs.textScale;
    }
    if (typeof prefs.reduceMotion === "boolean") {
      this.reduceMotion = prefs.reduceMotion;
      setInkFxReduceMotion(this.reduceMotion);
    }
    this.route(this.routeId);
  }

  private productOwned = false;
  private shellStarted = false;

  /** Boot 在产品入口调用：首帧进标题，而不是诊断页。 */
  adoptProductEntry(): void {
    this.productOwned = true;
    this.routeId = "title";
    if (this.shellStarted) {
      this.route("title");
    }
  }

  start(): void {
    this.refreshViewport();
    if (!this.shellStarted) {
      this.route(this.productOwned ? this.routeId : DIAGNOSTICS_SCREEN_ID);
    }
    view.on("canvas-resize", this.onResize, this);
    // UI 贴图皮肤在 Panel/Button 首次用到时自动异步加载（UiSkin.shared 内触发）；
    // bundle 不存在则安静回退到 Graphics。加载完成后 UiSkin 派发事件，这里重刷一次当前页。
    director.on(UI_SKIN_READY_EVENT, this.onSkinReady, this);
  }

  private onSkinReady(): void {
    this.route(this.routeId);
  }

  onDestroy(): void {
    director.off(UI_SKIN_READY_EVENT, this.onSkinReady, this);
    view.off("canvas-resize", this.onResize, this);
    // 壳层销毁后不再需要那句反馈，计时器一并收掉，不留悬空回调。
    this.clearFeedbackTimer();
    this.unmount();
  }

  /** 大厅类页面读账号与槽位；从 driver 拉最新一份，读完再重挂一次。 */
  private refreshLobbyData(screenId: string): void {
    const c = this.runController;
    if (!c || !LOBBY_DATA_SCREENS.has(screenId)) {
      return;
    }
    if (c.account) {
      this.account = c.account();
      this.syncReduceMotion();
    }
    if (screenId === "slots" && c.slots) {
      void c.slots().then((rows) => {
        this.savedSlots = rows;
        if (this.routeId === "slots") {
          this.mountRoute("slots");
        }
      });
    }
  }

  /** 模式页和大厅资料页靠壳层加一个返回键，否则进去就出不来。 */
  private mountBack(host: Node): void {
    const action = backActionFor(this.routeId);
    if (!action) {
      return;
    }
    const box = backButtonLayout(buildResponsiveFrame(this.viewport));
    makeButton(
      host,
      {
        action: { id: action.id, label: action.label, enabled: true, disabledReason: null, selected: false },
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        textScale: this.textScale,
      },
      () => this.dispatch(action.id),
    );
  }

  /** 当前活跃的那套页面渲染器。 */
  private page(): PageRenderers {
    return this.pages[this.activePage]!;
  }

  /** 八灵性相克表：只读 core 的 type-chart 投影，渲染层只排版。 */
  private typeChart() {
    return buildTypeChartModel(selectTypeChart());
  }

  /**
   * 切路由：换页走画卷横移（旧页左滑、新页跟进），同页刷新只重挂当前页。
   * 不能拿 this.routeId 对比：afterCommand 会先把 routeId 改成目标页再调 route。
   */
  route(screenId: string): void {
    // 上一段横移还没滑完就又换页：先把它收干净，别留一个没人管的旧页。
    this.settleHandscroll();
    const prev = this.lastMountedRoute;
    if (screenId === "starter" && prev !== "starter") {
      this.starterArt = "ready";
    }
    if (this.feedbackScreen !== null && this.feedbackScreen !== screenId) {
      this.feedback = null;
      this.feedbackScreen = null;
      this.clearFeedbackTimer();
    }
    this.cameFromBattle = prev !== null && BATTLE_BG.has(prev);
    const changed = prev !== null && screenId !== prev && !(BATTLE_BG.has(prev) && BATTLE_BG.has(screenId));
    this.lastMountedRoute = screenId;
    this.refreshLobbyData(screenId);
    if (changed && this.host) {
      this.beginHandscroll(screenId);
      return;
    }
    this.mountRoute(screenId);
  }

  /**
   * 画卷换页：旧页整页留在原地，新页用另一套渲染器池挂到右侧，两页一起横向平移。
   * 同一套池里的页面实例不能同时挂两页（会先把旧页卸载），所以才需要 A/B 两套。
   */
  private beginHandscroll(screenId: string): void {
    const outgoingHost = this.host;
    if (!outgoingHost) {
      this.mountRoute(screenId);
      return;
    }
    const outgoingPage = this.activePage;
    // 先摘下来：mountRoute 会卸载当前页，不能把旧页一起销毁。
    this.host = null;
    this.activePage = 1 - outgoingPage;
    this.mountRoute(screenId);
    const incoming = this.host;
    if (!incoming) {
      this.pages[outgoingPage].unmountAll();
      outgoingHost.removeFromParent();
      outgoingHost.destroy();
      return;
    }
    const running = { host: outgoingHost, page: outgoingPage, seam: null as Node | null };
    this.handscroll = running;
    running.seam = playHandscroll(this.node, outgoingHost, incoming, {
      width: this.viewport.design.width,
      height: this.viewport.design.height,
      reduceMotion: this.reduceMotion,
      onDone: () => {
        // 这中间又换了一页的话，这段收尾已经由 settleHandscroll 做过了。
        if (this.handscroll !== running) {
          return;
        }
        this.settleHandscroll();
      },
    });
  }

  /** 收掉正在播的画卷：停 tween、卸载旧页那套渲染器、销毁旧页节点。 */
  private settleHandscroll(): void {
    const running = this.handscroll;
    this.handscroll = null;
    if (!running) {
      return;
    }
    stopHandscroll([running.seam]);
    this.pages[running.page].unmountAll();
    if (running.host.isValid) {
      running.host.removeFromParent();
      running.host.destroy();
    }
  }

  private mountRoute(screenId: string): void {
    this.shellStarted = true;
    const renderer =
      screenId === DIAGNOSTICS_SCREEN_ID || screenId === GALLERY_ROUTE_ID
        ? "presentation"
        : selectRenderer(screenId, this.manifest, {
            globalLegacyFallback: this.globalLegacyFallback,
          });

    this.unmountCurrent();
    this.routeId = screenId;
    this.mount(renderer);
  }

  /** 逐页回退/切换：返回新 manifest，不就地改，避免出现两个所有者。 */
  setRenderer(screenId: string, renderer: RendererKind): void {
    this.manifest = withRenderer(screenId, renderer, this.manifest);
    if (this.routeId === screenId) {
      this.route(screenId);
    }
  }

  /** 全局回退：停止分发 → 销毁 → 保留状态 → 重挂 → 记录一次事件。 */
  setGlobalLegacyFallback(on: boolean): void {
    if (this.globalLegacyFallback === on) {
      return;
    }
    this.globalLegacyFallback = on;
    console.log("[AppShell] global legacy fallback", on ? "on" : "off");
    this.route(this.routeId);
  }

  currentModel(): ScreenModel | null {
    return this.model;
  }

  currentRenderer(): RendererKind | null {
    return this.mountedRenderer;
  }

  currentViewport(): Viewport {
    return this.viewport;
  }

  private mount(renderer: RendererKind): void {
    const canvasHost = new Node(`shell-host-${renderer}`);
    // 固定放在 UI_2D：Boot 节点在 DEFAULT 层，UI 相机只画 UI_2D/UI_3D，继承它的层会整屏空白。
    // 子节点都按 `parent.layer` 继承，所以只要宿主在 UI_2D，整页就在 UI_2D。
    canvasHost.layer = Layers.Enum.UI_2D;
    this.node.addChild(canvasHost);
    // boot.scene 里 Boot 挂在 UI 相机（z=1000）下面；宿主拉回画布平面，否则整页贴在相机近裁面上被裁掉。
    const world = this.node.worldPosition;
    canvasHost.setWorldPosition(world.x, world.y, 0);
    canvasHost.addComponent(UITransform);
    this.host = canvasHost;
    this.mountedRenderer = renderer;

    let host = canvasHost;
    // presentation 页是自足的独立画面：先铺一层不透明背景，遮住背后任何东西。
    // 按路由选背景贴图（有则用图，无则回退纯色）。legacy 回退不铺。
    if (renderer === "presentation") {
      // 背景铺满当前设计尺寸（跟窗口同比例），不再固定 750×1334，长屏上下不留空。
      makeBackdrop(canvasHost, {
        width: this.viewport.design.width,
        height: this.viewport.design.height,
        skin: backdropSkinFor(this.routeId),
      });
      const origin = contentCenterOffset(this.viewport);
      const page = new Node("page-safe");
      page.layer = canvasHost.layer;
      canvasHost.addChild(page);
      page.setPosition(origin.x, origin.y, 0);
      host = page;
    }

    if (this.routeId === DIAGNOSTICS_SCREEN_ID) {
      this.model = buildDiagnosticsModel({
        viewport: this.viewport,
        renderer,
        globalLegacyFallback: this.globalLegacyFallback,
      });
      this.page().diagnostics.mount(host, this.model);
      for (const line of this.model.lines) {
        console.log("[AppShell]", line);
      }
      return;
    }

    if (this.routeId === GALLERY_ROUTE_ID) {
      this.model = null;
      this.page().gallery.mount(host, {
        width: this.viewport.device.width,
        height: this.viewport.device.height,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
      });
      console.log("[AppShell] gallery mounted", this.viewport.orientation);
      return;
    }

    if (renderer === "presentation" && this.routeId === "title") {
      this.model = buildTitleModel({
        title: this.copy.title,
        subtitle: this.copy.subtitle,
        hint: this.copy.titleHint,
        state: this.resolveState("normal") as "normal",
        reason: this.resolveReason(),
        emptyHint: this.resolveEmptyHint("现在没有可开始的旅途，稍后再来"),
      });
      this.page().title.mount(host, this.model, {
        viewport: this.viewport,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    if (renderer === "presentation" && this.routeId === "mode") {
      this.model = buildModeModel({
        state: this.resolveState("normal") as "normal",
        reason: this.resolveReason(),
        emptyHint: this.resolveEmptyHint("暂时没有可选的模式"),
        modes: this.copy.modes,
        hint: this.copy.modeHint,
      });
      this.page().mode.mount(host, this.model, {
        viewport: this.viewport,
        textScale: this.textScale,
        onAction: (id) => this.dispatch(id),
      });
      this.mountBack(host);
      return;
    }

    if (renderer === "presentation" && OUTCOME_KINDS.has(this.routeId)) {
      const view = this.outcomeView ?? EMPTY_OUTCOME;
      const reveal = this.routeId === "hatch" ? view.hatched : view.details;
      this.model = buildOutcomeModel({
        kind: this.routeId as "victory",
        state: this.resolveState(reveal.length === 0 ? "empty" : "normal") as "normal",
        reason: this.resolveReason(),
        view,
        skipped: this.outcomeSkipped,
      });
      this.page().outcome.mount(host, this.model, {
        viewport: this.viewport,
        textScale: this.textScale,
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    if (renderer === "presentation" && PROGRESS_KINDS.has(this.routeId)) {
      const view = this.progressView ?? EMPTY_PROGRESS;
      const rows = PROGRESS_ITEMS[this.routeId](view);
      const blank = rows.length === 0;
      this.model = buildProgressModel({
        kind: this.routeId as "summary",
        state: this.resolveState(blank ? "empty" : "normal") as "normal",
        reason: this.resolveReason(),
        view,
      });
      this.page().progress.mount(host, this.model, {
        viewport: this.viewport,
        textScale: this.textScale,
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    // 战斗里的所有选择（术、换位、队伍、囊、目标、镇物）都不切整页：有战斗视图且有选项时，
    // 战斗画面留着，命令区就地换成选项列表（panel）。没有战斗视图（比如战后收契）或没有选项时，
    // 回退到原来的整页，不会露出空面板。
    const panelView = this.overlayView ?? EMPTY_OVERLAYS;
    if (
      renderer === "presentation" &&
      BATTLE_PANELS.has(this.routeId) &&
      this.battleView &&
      OVERLAY_ITEMS[this.routeId](panelView).length > 0
    ) {
      const battleModel = buildBattleModel({
        state: this.resolveState("normal") as "normal",
        reason: this.resolveReason(),
        view: this.battleView,
        showGold: this.account.settings.display.showGold,
      });
      const panelModel = buildOverlayModel({
        kind: this.routeId as "arts",
        state: this.resolveState("normal") as "normal",
        reason: this.resolveReason(),
        view: panelView,
        selectedId: this.overlaySelectedId,
      });
      this.model = panelModel;
      const selectedArt =
        this.routeId === "arts" && this.overlaySelectedId
          ? panelView.arts.find((row) => row.id === this.overlaySelectedId)
          : undefined;
      this.page().battle.mount(host, battleModel, {
        viewport: this.viewport,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
        showDamage: this.account.settings.display.showDamage,
        battleSpeed: this.account.settings.play.battleSpeed,
        // 已经在战斗里，不再整页淡入
        fadeIn: false,
        chart: this.typeChart(),
        panel: {
          model: panelModel,
          selectedId: this.overlaySelectedId,
          affinity: selectedArt?.affinity,
          // 术页长按看详情：行上带着 arts.json 的威力/灵力/效果，不另建一张表。
          arts: panelView.arts,
        },
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    if (renderer === "presentation" && OVERLAY_KINDS.has(this.routeId)) {
      const view = this.overlayView ?? EMPTY_OVERLAYS;
      const items = OVERLAY_ITEMS[this.routeId](view);
      this.model = buildOverlayModel({
        kind: this.routeId as "arts",
        state: this.resolveState(items.length === 0 ? "empty" : "normal") as "normal",
        reason:
          this.resolveReason() ??
          (this.routeId === "catch" ? "投出镇物，成功就入队。放过则继续赶路。" : undefined),
        view,
        selectedId: this.overlaySelectedId,
      });
      this.page().overlay.mount(host, this.model, {
        viewport: this.viewport,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    if (renderer === "presentation" && this.routeId === "battle") {
      const battleModel = !this.battleView
        ? buildBattleModel({
            state: this.resolveState("empty") as "normal",
            reason: this.resolveReason(),
            view: EMPTY_BATTLE_VIEW,
            showGold: this.account.settings.display.showGold,
          })
        : buildBattleModel({
            state: this.resolveState("normal") as "normal",
            reason: this.resolveReason(),
            view: this.battleView,
            showGold: this.account.settings.display.showGold,
          });
      this.model = battleModel;
      this.page().battle.mount(host, battleModel, {
        viewport: this.viewport,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
        showDamage: this.account.settings.display.showDamage,
        battleSpeed: this.account.settings.play.battleSpeed,
        // 从选术面板、弹层回来，或同页重挂，都已经在战斗里，不再整页淡入
        fadeIn: this.cameFromBattle ? false : true,
        chart: this.typeChart(),
        onAction: (id) => this.dispatch(id),
      });
      return;
    }

    if (renderer === "presentation" && this.routeId === "starter") {
      const view = selectStarter(this.account, "starter-seed");
      const derivedState =
        this.starterArt === "error" ? "error" : this.starterArt === "loading" ? "loading" : "normal";
      const resolvedState = this.resolveState(derivedState);
      const starterModel = buildStarterModel({
        state: resolvedState as "normal",
        view,
        selectedId: this.starterSelectedId,
        art: this.starterArt,
        reason:
          this.resolveReason() ??
          (this.starterArt === "error" ? "立绘载入失败" : undefined),
      });
      this.model = starterModel;
      this.page().starter.mount(host, starterModel, {
        viewport: this.viewport,
        textScale: this.textScale,
        reduceMotion: this.reduceMotion,
        onAction: (id) => this.dispatch(id),
        onArtFail: () => this.noteStarterArtFailed(),
      });
      return;
    }

    if (renderer === "presentation") {
      const model = this.buildLobbyModel(this.routeId);
      if (model) {
        this.model = model;
        this.page().lobby.mount(host, model, {
          viewport: this.viewport,
          textScale: this.textScale,
          // 存档页的主行动就是槽1，要和其余槽排在同一个列表里。
          primaryInList: this.routeId === "slots",
          ...(this.feedback ? { feedback: this.feedback } : {}),
          onAction: (id) => this.dispatch(id),
        });
        this.mountBack(host);
        return;
      }
    }

    // U1 不迁移产品页：非诊断路由一律交回 legacy 呈现，由 Boot 负责。
    this.model = null;
    console.log("[AppShell] legacy renderer owns", this.routeId);
  }

  /** 卸载当前页：只动活跃那套渲染器与它的宿主节点。 */
  private unmountCurrent(): void {
    this.page().unmountAll();
    if (this.host) {
      this.host.removeFromParent();
      this.host.destroy();
      this.host = null;
    }
    this.mountedRenderer = null;
    this.model = null;
  }

  /** 壳层销毁：两套渲染器、正在播的画卷、两个宿主全部收干净。 */
  private unmount(): void {
    this.settleHandscroll();
    this.unmountCurrent();
    this.pages[1 - this.activePage].unmountAll();
  }

  private onResize(): void {
    const before = this.viewport.design;
    this.refreshViewport();
    const after = this.viewport.design;
    const sameDesign = before.width === after.width && before.height === after.height;
    if (sameDesign) {
      return;
    }
    // 设计尺寸变了（转屏、改窗口比例）：当前页按新尺寸重挂。壳层瞬时状态（弹层选中、未提交选择）保留。
    this.route(this.routeId);
  }

  /** 方向变化只更新 viewport model；页面 state 与未提交选择不受影响。 */
  private refreshViewport(): void {
    const win = screen.windowSize;
    const draft = buildViewport({ width: win.width, height: win.height });
    view.setDesignResolutionSize(draft.design.width, draft.design.height, ResolutionPolicy.EXACT_FIT);
    this.realignCanvas();
    this.viewport = buildViewport({
      width: win.width,
      height: win.height,
      safeArea: this.readSafeArea(draft.design),
    });
  }

  /**
   * 引擎的 Canvas Widget 不会在同一帧跟着新设计分辨率重排：横屏时 Canvas 仍是竖屏尺寸，
   * UI 相机也停在旧位置，画面缩在中间、两侧留灰边。这里立刻对齐一次，并让 Canvas 把相机重新摆正。
   */
  private realignCanvas(): void {
    const canvas = director.getScene()?.getComponentInChildren(Canvas);
    if (!canvas) {
      return;
    }
    canvas.getComponent(Widget)?.updateAlignment();
    (canvas as unknown as { _onResizeCamera?: () => void })._onResizeCamera?.();
  }

  private readSafeArea(design: { width: number; height: number }): {
    top: number;
    bottom: number;
    left: number;
    right: number;
  } {
    // 引擎给的是设计像素 Rect（原点左下），不是 { top, bottom, left, right }。
    const rect = sys.getSafeAreaRect(false);
    return {
      left: Math.max(0, rect.x),
      bottom: Math.max(0, rect.y),
      right: Math.max(0, design.width - rect.x - rect.width),
      top: Math.max(0, design.height - rect.y - rect.height),
    };
  }
}
