import { Graphics, Label, Node, Tween, UIOpacity, UITransform, tween, Color } from "cc";
import {
  COLOR,
  MATCH_MARK,
  MOTION,
  SPACE,
  TYPE,
  battleLayout,
  battlePanelLayout,
  buildArtDetailSheet,
  buildResponsiveFrame,
  hasMark,
  hpRatio,
  hpTone,
  inkToneForAffinity,
  matchColor,
  motionDurationMs,
  type ArtDetailSheet,
  type Matchup,
  type ScreenModel,
  type TypeChartModel,
  type Viewport,
} from "../../vendor/jinglingPresentation";
import { attachPortraitSprite } from "../../ui/portrait";
import {
  HIT_FX,
  portraitFacesLeft,
  type BattleItemView,
  type OverlayItemView,
} from "../../vendor/jinglingCore";
import { playArtCast, stopArtCast } from "../ui/ArtFx.ts";
import { makeButton } from "../ui/Button.ts";
import { collapseFighter, idleBreath, lungeFighter, shakeAndSquash, stopFighterFx, stopIdleBreath } from "../ui/HitFx.ts";
import { mountItemStrip } from "../ui/ItemStrip.ts";
import { makeHpBar, type HpBarHandle, type HpBarTone } from "../ui/HpBar.ts";
import { playInkSplash } from "../ui/InkSplash.ts";
import { makePanel } from "../ui/Panel.ts";
import { playSealEcho, stopSealEcho } from "../ui/SealFx.ts";
import { addLabel } from "../ui/Text.ts";

export interface BattleRenderOptions {
  readonly viewport: Viewport;
  readonly textScale?: number;
  readonly reduceMotion?: boolean;
  readonly onAction?: (actionId: string) => void;
  /** 战斗里换页（选术再回战斗）时不要再整页淡入，否则每点一下都闪一次。缺省淡入。 */
  readonly fadeIn?: boolean;
  /**
   * 战斗选择面板（术、换位、队伍、囊、目标、镇物）：有它就把命令区就地换成选项列表
   * （立绘、名牌、血条、物品栏都不动，不切整页）。模型来自 overlay 页。
   */
  readonly panel?: {
    readonly model: ScreenModel;
    readonly selectedId: string | null;
    /** 当前选中术的灵性 id，出术起手墨色用。 */
    readonly affinity?: string;
    /** 当前弹层的原始行：术页长按看详情要用到行上的 `art` 数据（同一份 arts.json）。 */
    readonly arts?: readonly OverlayItemView[];
  };
  /** 八灵性相克表，右上角「？」打开。数据来自 core 的 `selectTypeChart()`。 */
  readonly chart?: TypeChartModel;
  /** 设置「伤害数字」关掉时不飘字。缺省显示。 */
  readonly showDamage?: boolean;
  /** 设置倍速，缩短血条缓降。缺省 1。 */
  readonly battleSpeed?: number;
}

interface Plate {
  readonly spiritId: string;
  readonly name: string;
  readonly level: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly status: string;
  readonly affinity: string;
  /** 相性：克制 / 受制 / 平常。名牌只画颜色 + 箭头，不写一句话。 */
  readonly match: Matchup;
}

/** ScreenModel 加上战斗名牌。渲染层只读这些字段，不从文案里拆血量。 */
interface BattleMountModel extends ScreenModel {
  readonly items: readonly BattleItemView[];
  readonly plates: {
    readonly foe: Plate;
    readonly ally: Plate;
  };
}

interface RatioState {
  ratio: number;
}

/**
 * battle 页 renderer。只把 ScreenModel 和名牌画出来：
 * 顶栏、敌我立绘与名牌、命令区、底部战况。
 * 不算伤害、不改状态、不读玩法对象。
 */
export class BattleScreen {
  private root: Node | null = null;
  private readonly lastRatio = new Map<string, number>();
  private readonly ratioStates: RatioState[] = [];
  private showDamage = true;
  private battleSpeed = 1;
  /** 这一下打在对手身上时，飘字要带上克制或受制。 */
  private hitWord: "" | "克制" | "受制" = "";
  private textScale = 1;
  private allyArt: Node | null = null;
  private foeArt: Node | null = null;
  /** 呼吸载体：受击 tween 打在 holder 上，呼吸打在里面的 breath 子节点上，两者不抢同一 target。 */
  private readonly breathNodes: Node[] = [];
  /** 还在飞的镇物回声；卸载时一并收掉。 */
  private sealToken: Node | null = null;
  /** 还在飞的出术墨线；卸载时先停 tween 再销毁，避免换页后又下发一次命令。 */
  private castToken: Node | null = null;
  /** 这一帧里谁掉了血：装备时两侧立绘还没都挂上，先记下来，都挂完了再一起播。 */
  private readonly pendingHits: ("ally" | "foe")[] = [];

  mount(parent: Node, model: BattleMountModel, opts: BattleRenderOptions): Node {
    this.unmount();
    const scale = opts.textScale ?? 1;
    this.textScale = scale;
    this.showDamage = opts.showDamage !== false;
    this.battleSpeed = Math.max(1, opts.battleSpeed ?? 1);
    const reduceMotion = opts.reduceMotion ?? false;
    const frame = buildResponsiveFrame(opts.viewport);
    const layout = battleLayout(frame);

    const root = new Node("battle-screen");
    root.layer = parent.layer;
    parent.addChild(root);
    this.root = root;

    // 战斗页空地热区：点空处不静默，把“该点哪个控件”写进战况。热区挂成第一个子节点，
    // 面板按钮/命令按钮在它上面，照常先接点击；选择面板里点空处也能落到这里（target.miss）。
    if (opts.onAction) {
      const missScreen = opts.panel?.model.screenId ?? "battle";
      const miss = new Node("battle-miss");
      miss.layer = root.layer;
      root.addChild(miss);
      miss.addComponent(UITransform).setContentSize(frame.content.width, frame.content.height);
      miss.on(Node.EventType.TOUCH_END, () => opts.onAction?.(`${missScreen}.miss`), miss);
    }

    const top = makePanel(root, {
      name: "top-bar",
      skin: "topbar",
      x: layout.topBar.x,
      y: layout.topBar.y,
      width: layout.topBar.width,
      height: layout.topBar.height,
    });
    addLabel(top, {
      text: headerText(model.lines),
      x: 0,
      y: 0,
      width: layout.topBar.width - SPACE.lg,
      fontSize: TYPE.body * scale,
      tone: "ink",
    });
    // 右上角「？」：翻开八灵性相克表。只是战斗页上的一层纸，不换路由。
    this.mountChartButton(root, layout.help, frame, scale, opts);

    // 敌方在右上要朝左看我方，我方在左下要朝右看敌方；立绘本身朝向不一，按清单决定翻不翻。
    const flipFoe = !portraitFacesLeft(model.plates.foe.spiritId);
    const flipAlly = portraitFacesLeft(model.plates.ally.spiritId);
    const logText = opts.panel ? "" : (model.reason ?? logLine(model.lines));
    this.hitWord = hitWord(logText);
    const foeTap = plateTapAction(model, opts.panel);
    this.placeFighter(
      root,
      "foe",
      model.plates.foe,
      layout.foeArt,
      layout.foePlate,
      flipFoe,
      scale,
      reduceMotion,
      foeTap && opts.onAction ? () => opts.onAction?.(foeTap) : undefined,
    );
    this.placeFighter(root, "ally", model.plates.ally, layout.allyArt, layout.allyPlate, flipAlly, scale, reduceMotion);
    // 两侧都就位后再播回声：掉血那一下的出手方扑击、挨打方抖动压扁。
    this.playHitEcho(reduceMotion);

    if (logText) {
      const log = makePanel(root, {
        name: "log",
        skin: "log_bubble",
        x: layout.log.x,
        y: layout.log.y,
        width: layout.log.width,
        height: layout.log.height,
      });
      addLabel(log, {
        text: logText,
        x: 0,
        y: 0,
        width: layout.log.width - SPACE.lg,
        fontSize: TYPE.body * scale,
        tone: "ink",
        wrap: true,
      });
    }

    mountItemStrip(root, { frame, items: model.items, textScale: scale, layout });

    if (opts.panel) {
      this.mountPanel(root, opts.panel, frame, scale, opts.onAction, reduceMotion);
    }

    const actions = opts.panel
      ? []
      : model.primaryAction
        ? [model.primaryAction, ...model.secondaryActions]
        : model.secondaryActions;
    actions.forEach((action, index) => {
      const slot = layout.commands[index];
      if (!slot) {
        return;
      }
      const verb = action.id.split(".").pop() ?? "";
      makeButton(
        root,
        {
          action,
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          primary: index === 0,
          textScale: scale,
          icon: `icon_${verb}`,
        },
        action.enabled && opts.onAction ? () => opts.onAction?.(action.id) : undefined,
      );
    });

    const fadeIn = opts.fadeIn;
    if (fadeIn !== false) {
      const opacity = root.addComponent(UIOpacity);
      opacity.opacity = 0;
      tween(opacity)
        .to(motionDurationMs(MOTION.fast, reduceMotion) / 1000, { opacity: 255 })
        .start();
    }

    return root;
  }

  /**
   * 把选择列表画在命令区：最多一屏能放的选项 + 操作行（确认/返回/放过）。选中的选项描朱砂边。
   * 术、换位、队伍、囊、目标、镇物都走这一条，不再切整页。
   */
  private mountPanel(
    root: Node,
    panel: NonNullable<BattleRenderOptions["panel"]>,
    frame: ReturnType<typeof buildResponsiveFrame>,
    scale: number,
    onAction: ((actionId: string) => void) | undefined,
    reduceMotion: boolean,
  ): void {
    const model = panel.model;
    const confirm = model.primaryAction;
    const others = model.secondaryActions.filter(
      (action) => !action.id.includes(".pick.") && !action.id.includes(".inspect.") && !action.id.includes(".use.") && !action.id.includes(".throw."),
    );
    const rows = model.secondaryActions.filter((action) => !others.includes(action));
    const actions = [...(confirm ? [confirm] : []), ...others];
    const layout = battlePanelLayout(frame, rows.length, actions.length);
    const battle = battleLayout(frame);

    rows.slice(0, layout.skills.length).forEach((action, index) => {
      const slot = layout.skills[index];
      if (!slot) {
        return;
      }
      const selected = panel.selectedId !== null && action.id.endsWith(`.${panel.selectedId}`);
      // 术签只写名字：长按才翻开详情（名字 / 灵性 / 威力 / 灵力 / 效果），不再挤在按钮上。
      const artRow = panel.model.screenId === "arts" ? this.artRowOf(panel, action.id) : null;
      const button = makeButton(
        root,
        {
          action,
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          primary: selected,
          textScale: scale,
          ...(artRow
            ? {
                onHold: () => {
                  const sheet = buildArtDetailSheet(artRow);
                  if (sheet) {
                    this.mountArtSheet(root, sheet, frame, scale);
                  }
                },
              }
            : {}),
        },
        action.enabled && onAction ? () => onAction(action.id) : undefined,
      );
      if (selected) {
        const ring = new Node("selected-ring");
        ring.layer = button.layer;
        button.addChild(ring);
        ring.addComponent(UITransform).setContentSize(slot.width, slot.height);
        const outline = ring.addComponent(Graphics);
        outline.rect(-slot.width / 2, -slot.height / 2, slot.width, slot.height);
        outline.lineWidth = SPACE.xs;
        outline.strokeColor = new Color(COLOR.accent[0], COLOR.accent[1], COLOR.accent[2], 255);
        outline.stroke();
      }
    });
    actions.forEach((action, index) => {
      const slot = layout.actions[index];
      if (!slot) {
        return;
      }
      makeButton(
        root,
        {
          action,
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          primary: index === 0 && confirm !== null && action.enabled,
          textScale: scale,
        },
        action.enabled && onAction
          ? () => {
              // 收契确认：镇物先飞向对手立绘，落定后才下发命令（时长全取 core 的 CATCH_FX）。
              // 减少动效时 playSealEcho 返回 null，这里立即下发。
              if (panel.model.screenId === "catch" && action.id.endsWith(".confirm")) {
                // 回声还没落定：这次点击不再叠一颗，也不重复下发。
                if (this.sealToken?.isValid) {
                  return;
                }
                const token = playSealEcho(root, {
                  from: { x: slot.x, y: slot.y },
                  to: { x: battle.foeArt.x, y: battle.foeArt.y },
                  caught: null,
                  reduceMotion,
                  onSettle: () => onAction(action.id),
                });
                if (token) {
                  this.sealToken = token;
                  return;
                }
              }
              if (action.id === "arts.pick.confirm") {
                // 出术起手：一道灵性色墨线从己方飞向对手，落定才下发命令。
                // 减少动效时 playArtCast 返回 null，这里立即下发；正在飞时吞掉连点。
                if (this.castToken?.isValid) {
                  return;
                }
                const holder = this.allyArt;
                const foe = this.foeArt;
                if (holder && foe) {
                  const token = playArtCast(root, {
                    from: { x: holder.position.x, y: holder.position.y },
                    to: { x: foe.position.x, y: foe.position.y },
                    tone: inkToneForAffinity(panel.affinity ?? ""),
                    reduceMotion,
                    onSettle: () => onAction(action.id),
                  });
                  if (token) {
                    this.castToken = token;
                    return;
                  }
                }
              }
              onAction(action.id);
            }
          : undefined,
      );
    });
  }

  /** 术页里某个 action 对应的原始行（长按详情要用行上的 art 数据，仍是同一份 arts.json）。 */
  private artRowOf(
    panel: NonNullable<BattleRenderOptions["panel"]>,
    actionId: string,
  ): OverlayItemView | null {
    const id = actionId.split(".").pop() ?? "";
    return panel.arts?.find((row) => row.id === id) ?? null;
  }

  /** 右上角「？」：点开八灵性相克表。只是战斗页上的一层纸，不换路由。 */
  private mountChartButton(
    root: Node,
    slot: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
    frame: ReturnType<typeof buildResponsiveFrame>,
    scale: number,
    opts: BattleRenderOptions,
  ): void {
    const action = { id: "battle.chart", label: "？", enabled: true, disabledReason: null, selected: false };
    makeButton(
      root,
      { action, x: slot.x, y: slot.y, width: slot.width, height: slot.height, textScale: scale },
      () => {
        if (opts.chart) {
          this.mountChartSheet(root, opts.chart, frame, scale);
        }
      },
    );
  }

  /** 弹层底板：压暗一层墨，点空白处收起，点击不透给底下战场。 */
  private mountSheetRoot(
    root: Node,
    name: string,
    frame: ReturnType<typeof buildResponsiveFrame>,
  ): Node {
    const layer = new Node(name);
    layer.layer = root.layer;
    root.addChild(layer);
    layer.addComponent(UITransform).setContentSize(frame.content.width, frame.content.height);
    layer.on(
      Node.EventType.TOUCH_END,
      () => {
        if (layer.isValid) {
          layer.destroy();
        }
      },
      layer,
    );
    const dim = new Node("dim");
    dim.layer = root.layer;
    layer.addChild(dim);
    const w = frame.content.width * 2;
    const h = frame.content.height * 2;
    dim.addComponent(UITransform).setContentSize(w, h);
    const ink = dim.addComponent(Graphics);
    ink.rect(-w / 2, -h / 2, w, h);
    ink.fillColor = new Color(COLOR.ink[0], COLOR.ink[1], COLOR.ink[2], 150);
    ink.fill();
    return layer;
  }

  /** 长按术签弹出的详情：名字、灵性、威力、灵力（剩余/上限）、效果。 */
  private mountArtSheet(
    root: Node,
    sheet: ArtDetailSheet,
    frame: ReturnType<typeof buildResponsiveFrame>,
    scale: number,
  ): Node {
    const layer = this.mountSheetRoot(root, "art-sheet", frame);
    const width = Math.min(frame.content.width - SPACE.lg * 2, SPACE.xl * 12);
    const titleH = TYPE.title * scale * TYPE.lineHeightRatio;
    const lineH = TYPE.caption * scale * TYPE.lineHeightRatio;
    const height = titleH + SPACE.lg * 2 + sheet.lines.length * (lineH + SPACE.xs) + SPACE.xl;
    // 详情页要能读：面板几乎不透明，别让底下的术签/立绘透出来干扰。
    const panel = makePanel(layer, { name: "art-detail", x: 0, y: 0, width, height, alpha: 250 });
    let y = height / 2 - SPACE.lg - titleH / 2;
    addLabel(panel, {
      text: sheet.title,
      x: 0,
      y,
      width: width - SPACE.lg,
      fontSize: TYPE.title * scale,
      heading: true,
    });
    y -= titleH / 2 + SPACE.md;
    for (const line of sheet.lines) {
      addLabel(panel, {
        text: line,
        x: 0,
        y,
        width: width - SPACE.lg,
        fontSize: TYPE.caption * scale,
        tone: "ink",
      });
      y -= lineH + SPACE.xs;
    }
    addLabel(panel, {
      text: "点空白处收起",
      x: 0,
      y: -height / 2 + SPACE.md,
      width: width - SPACE.lg,
      fontSize: TYPE.caption * scale,
      tone: "muted",
    });
    return layer;
  }

  /** 八灵性相克表：9×9 网格（行列头 + 8×8 倍率），倍率按三档上色。 */
  private mountChartSheet(
    root: Node,
    chart: TypeChartModel,
    frame: ReturnType<typeof buildResponsiveFrame>,
    scale: number,
  ): Node {
    const layer = this.mountSheetRoot(root, "chart-sheet", frame);
    const cols = chart.labels.length;
    const titleH = TYPE.title * scale * TYPE.lineHeightRatio;
    const lineH = TYPE.caption * scale * TYPE.lineHeightRatio;
    // 格子同时受宽高限制：横屏时高度不够，宁可格子小一圈也不能把图撑出屏幕。
    const cellByWidth = (frame.content.width - SPACE.xl * 2) / (cols + 1);
    const cellByHeight =
      (frame.content.height - titleH - lineH * 2 - SPACE.lg * 2 - SPACE.md) / (cols + 1);
    const cell = Math.max(SPACE.md, Math.min(cellByWidth, cellByHeight, SPACE.xl * 1.6));
    const width = cell * (cols + 1) + SPACE.lg;
    const height = titleH + lineH * 2 + cell * (cols + 1) + SPACE.lg * 2 + SPACE.md;
    const panel = makePanel(layer, { name: "chart", x: 0, y: 0, width, height, alpha: 250 });
    let y = height / 2 - SPACE.lg - titleH / 2;
    addLabel(panel, {
      text: chart.title,
      x: 0,
      y,
      width: width - SPACE.lg,
      fontSize: TYPE.title * scale,
      heading: true,
    });
    y -= titleH / 2 + SPACE.sm;
    addLabel(panel, {
      text: chart.hint,
      x: 0,
      y: y - lineH / 2,
      width: width - SPACE.lg,
      fontSize: TYPE.caption * scale,
      tone: "muted",
      wrap: true,
    });
    const gridTop = y - lineH * 2 - cell / 2;
    const left = -width / 2 + SPACE.md + cell / 2;
    chart.labels.forEach((label, column) => {
      addLabel(panel, {
        text: label,
        x: left + cell * (column + 1),
        y: gridTop,
        width: cell,
        fontSize: TYPE.caption * scale,
        tone: "muted",
      });
    });
    chart.rows.forEach((row, index) => {
      const rowY = gridTop - cell * (index + 1);
      addLabel(panel, {
        text: row.label,
        x: left,
        y: rowY,
        width: cell,
        fontSize: TYPE.caption * scale,
        tone: "muted",
      });
      row.cells.forEach((entry, column) => {
        addLabel(panel, {
          text: entry.text,
          x: left + cell * (column + 1),
          y: rowY,
          width: cell,
          fontSize: TYPE.caption * scale,
          ...(hasMark(entry.match) ? { color: matchColor(entry.match) } : { tone: "muted" as const }),
        });
      });
    });
    const legendY = gridTop - cell * (cols + 1) + cell / 2 - SPACE.sm;
    chart.legend.forEach((entry, index) => {
      addLabel(panel, {
        text: entry.text,
        x: (index - (chart.legend.length - 1) / 2) * (width / chart.legend.length),
        y: legendY,
        width: width / chart.legend.length,
        fontSize: TYPE.caption * scale,
        ...(hasMark(entry.match) ? { color: matchColor(entry.match) } : { tone: "muted" as const }),
      });
    });
    return layer;
  }

  unmount(): void {
    for (const state of this.ratioStates) {
      Tween.stopAllByTarget(state);
    }
    this.ratioStates.length = 0;
    stopFighterFx([this.allyArt, this.foeArt]);
    stopIdleBreath(this.breathNodes);
    this.breathNodes.length = 0;
    stopSealEcho([this.sealToken]);
    this.sealToken = null;
    stopArtCast([this.castToken]);
    this.castToken = null;
    this.allyArt = null;
    this.foeArt = null;
    this.pendingHits.length = 0;
    if (!this.root) {
      return;
    }
    this.root.removeFromParent();
    this.root.destroy();
    this.root = null;
  }

  isMounted(): boolean {
    return this.root !== null;
  }

  private placeFighter(
    root: Node,
    side: "ally" | "foe",
    plate: Plate,
    art: { x: number; y: number; width: number; height: number },
    nameplate: { x: number; y: number; width: number; height: number },
    flip: boolean,
    scale: number,
    reduceMotion: boolean,
    onTap?: () => void,
  ): void {
    const holder = new Node(`${side}-art`);
    holder.layer = root.layer;
    root.addChild(holder);
    holder.addComponent(UITransform).setContentSize(art.width, art.height);
    holder.setPosition(art.x, art.y, 0);
    if (flip) {
      holder.setScale(-1, 1, 1);
    }
    // 立绘挂在一个 breath 子节点上：扮演时只缩放这一层，受击的位移/压扁仍在 holder 上。
    const breath = new Node("breath");
    breath.layer = root.layer;
    holder.addChild(breath);
    attachPortraitSprite(breath, plate.spiritId, art.width, art.height);
    if (side === "ally") {
      this.allyArt = holder;
    } else {
      this.foeArt = holder;
    }
    if (plate.status === "倒下") {
      // 倒下：下沉收起来，不再呼吸。
      collapseFighter(holder, reduceMotion, this.battleSpeed);
    } else {
      // 待机呼吸：两侧错开相位，同屏不像节拍器。减少动效时不呼吸（idleBreath 自己会跳过）。
      if (idleBreath(breath, reduceMotion, side === "ally" ? 0 : 1.1)) {
        this.breathNodes.push(breath);
      }
    }

    const panel = makePanel(root, {
      name: `${side}-plate`,
      skin: "nameplate",
      x: nameplate.x,
      y: nameplate.y,
      width: nameplate.width,
      height: nameplate.height,
    });
    const title = [plate.name, plate.affinity, `Lv ${plate.level}`, plate.status === "常态" ? "" : plate.status]
      .filter((part) => part.length > 0)
      .join("  ");
    // 名牌只留名字 + 灵性 + 等级 + 血条。相性不再写一句「克木、怕潮」，
    // 改成右上角一个颜色箭头：绿 ↑ 克制、红 ↓ 受制，平常不画。
    const titleY = nameplate.height / 2 - SPACE.lg;
    addLabel(panel, {
      text: title,
      x: -SPACE.sm,
      y: titleY,
      width: nameplate.width - SPACE.md - SPACE.lg,
      fontSize: TYPE.body * scale,
      tone: "ink",
    });
    if (hasMark(plate.match)) {
      addLabel(panel, {
        text: MATCH_MARK[plate.match],
        x: nameplate.width / 2 - SPACE.md,
        y: titleY,
        width: SPACE.lg,
        fontSize: TYPE.title * scale,
        color: matchColor(plate.match),
      });
    }

    const numberWidth = SPACE.xl * 2;
    const barWidth = nameplate.width - SPACE.lg * 2 - numberWidth;
    const ratio = hpRatio(plate.hp, plate.maxHp);
    const barY = -SPACE.sm;
    const barH = SPACE.lg;
    const bar = makeHpBar(panel, {
      x: -numberWidth / 2,
      y: barY,
      width: barWidth,
      height: barH,
      ratio,
      tone: hpTone(side, ratio),
    });
    addLabel(panel, {
      text: `${plate.hp}/${plate.maxHp}`,
      x: nameplate.width / 2 - SPACE.md - numberWidth / 2,
      y: barY,
      width: numberWidth,
      fontSize: TYPE.caption * scale,
      tone: "muted",
    });
    this.animateRatio(`${side}:${plate.spiritId}`, bar, ratio, side, reduceMotion, holder, plate.maxHp);
    if (onTap && plate.status !== "倒下") {
      holder.on(Node.EventType.TOUCH_END, () => onTap(), holder);
      panel.on(Node.EventType.TOUCH_END, () => onTap(), panel);
    }
  }

  private animateRatio(
    key: string,
    bar: HpBarHandle,
    ratio: number,
    side: "ally" | "foe",
    reduceMotion: boolean,
    art: Node,
    maxHp: number,
  ): void {
    const from = this.lastRatio.get(key) ?? ratio;
    this.lastRatio.set(key, ratio);
    if (ratio === from) {
      // 血量没变：血条构造时已是目标值，不需要缓降，也不用白跑一段逐帧重绘。
      return;
    }
    const state: RatioState = { ratio: from };
    this.ratioStates.push(state);
    const seconds = motionDurationMs(MOTION.normal, reduceMotion) / 1000 / this.battleSpeed;
    tween(state)
      .to(seconds, { ratio }, {
        onUpdate: () => bar.setRatio(state.ratio, hpTone(side, state.ratio)),
      })
      .start();

    if (ratio < from) {
      if (!reduceMotion) {
        bar.flashTrail(from, ratio);
      }
      // 掉血时在立绘上溅一团墨（我方受伤用朱砂，敌方用浓墨）；「减少动效」下不播，没有 shader 素材时只剩闪白。
      const holderSize = art.getComponent(UITransform)?.contentSize;
      if (!reduceMotion && art.parent && holderSize) {
        playInkSplash(art.parent, {
          x: art.position.x,
          y: art.position.y,
          size: Math.max(holderSize.width, holderSize.height) * 1.1,
          tone: side === "ally" ? COLOR.accent : COLOR.ink,
        });
      }
      if (this.showDamage && art.parent) {
        const lost = Math.max(1, Math.round((from - ratio) * maxHp));
        const word = side === "foe" ? this.hitWord : "";
        const mark = addLabel(art.parent, {
          text: word ? `${word} -${lost}` : `-${lost}`,
          x: art.position.x,
          y: art.position.y + SPACE.xl,
          width: word ? SPACE.xl * 5 : SPACE.xl * 2,
          fontSize: TYPE.body * this.textScale,
          tone: word === "克制" || side === "ally" ? "accent" : "ink",
        });
        const fade = mark.addComponent(UIOpacity);
        fade.opacity = 255;
        tween(fade)
          .to(seconds, { opacity: 0 })
          .call(() => {
            if (mark.isValid) {
              mark.destroy();
            }
          })
          .start();
      }
      const opacity = art.getComponent(UIOpacity) ?? art.addComponent(UIOpacity);
      Tween.stopAllByTarget(opacity);
      opacity.opacity = 255;
      // 闪白全长取自 core 的 HIT_FX（秒），减少动效时压到上限；倍速只缩短播放。
      const dim = motionDurationMs(HIT_FX.flashDim * 1000, reduceMotion) / 1000 / this.battleSpeed;
      const back = motionDurationMs((HIT_FX.flashEnd - HIT_FX.flashDim) * 1000, reduceMotion) / 1000 / this.battleSpeed;
      tween(opacity).to(dim, { opacity: 120 }).to(back, { opacity: 255 }).start();
      // 回声记在队列里：一侧掉血时另一侧（出手方）的立绘可能还没挂上。
      this.pendingHits.push(side);
    }
  }

  /**
   * 打中有回声：挨打方抖动＋压扁，出手方朝对手扑一下。两侧同一回合都掉血时只抖不扑，
   * 免得两条 tween 抢同一个节点。时长都从 core 的 HIT_FX 来，走 reduce-motion 上限。
   */
  private playHitEcho(reduceMotion: boolean): void {
    const hits = this.pendingHits.splice(0);
    const both = hits.includes("ally") && hits.includes("foe");
    for (const side of hits) {
      const defender = side === "ally" ? this.allyArt : this.foeArt;
      if (defender) {
        shakeAndSquash(defender, reduceMotion, this.battleSpeed);
      }
      const attacker = side === "ally" ? this.foeArt : this.allyArt;
      if (attacker && !both) {
        // 我方面朝对手（右上），敌方面朝我方（左下）。
        lungeFighter(attacker, side === "foe", reduceMotion, this.battleSpeed);
      }
    }
  }
}

function plateTapAction(model: ScreenModel, panel: BattleRenderOptions["panel"]): string | null {
  if (panel) {
    if (panel.model.screenId !== "arts" && panel.model.screenId !== "target") {
      return null;
    }
    const confirm = panel.model.primaryAction;
    return confirm?.enabled ? confirm.id : null;
  }
  const art = model.primaryAction?.id === "battle.art"
    ? model.primaryAction
    : model.secondaryActions.find((action) => action.id === "battle.art");
  return art?.enabled ? art.id : null;
}

function headerText(lines: readonly string[]): string {
  const wave = lines.find((line) => line.startsWith("第")) ?? "";
  const gold = lines.find((line) => line.startsWith("金")) ?? "";
  const party = lines.find((line) => line.startsWith("队伍")) ?? "";
  return [wave, gold, party].filter((line) => line.length > 0).join(" • ");
}

function logLine(lines: readonly string[]): string {
  const reserved = ["第", "金", "敌", "我", "队伍"];
  return lines
    .filter((line) => !reserved.some((prefix) => line.startsWith(prefix)))
    .join(" ");
}

function hitWord(log: string): "" | "克制" | "受制" {
  if (log.includes("克制")) {
    return "克制";
  }
  if (log.includes("受制")) {
    return "受制";
  }
  return "";
}
