import { Color, EventTouch, Graphics, Label, Node, Sprite, Tween, UIOpacity, UITransform, Vec3, tween } from "cc";
import {
  COLOR,
  INK_FX,
  LONG_PRESS_MS,
  MATCH_MARK,
  MIN_HIT_SIZE,
  RADIUS,
  SPACE,
  TYPE,
  assertHitArea,
  hasMark,
  matchColor,
  pressKind,
  type Rgb,
  type ScreenAction,
} from "../../vendor/jinglingPresentation";
import { UiSkin, applyUiFont } from "./UiSkin.ts";
import { inkFxReduceMotion, playInkSplash } from "./InkSplash.ts";

function color(token: Rgb, alpha = 255): Color {
  return new Color(token[0], token[1], token[2], alpha);
}

/** 压暗：向黑插值（f<1 越小越暗）。用于描边。 */
function shade(token: Rgb, f: number): Color {
  return new Color(Math.round(token[0] * f), Math.round(token[1] * f), Math.round(token[2] * f), 255);
}

/** 按下 60ms 缩到 0.94，松开或取消 90ms 回到 1。都低于减少动效的 150ms 上限。 */
const PRESS_SCALE = 0.94;
const PRESS_IN_SEC = 0.06;
const PRESS_OUT_SEC = 0.09;

/** 选中行那一道朱砂细边（设计像素）。比禁用态的淡墨描边重，但不抢主行动。 */
const SELECTED_BORDER = 3;

function scaleTo(node: Node, scale: number, seconds: number): void {
  Tween.stopAllByTarget(node);
  tween(node)
    .to(seconds, { scale: new Vec3(scale, scale, 1) })
    .start();
}

export interface ButtonOptions {
  readonly action: ScreenAction;
  /** 禁用时是否在按钮下半显示原因。列表行原因往往相同，关掉避免重复；缺省显示。 */
  readonly showReason?: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** 一级行动用 accent 底，其余用 slip 底；同屏只应有一个 primary。 */
  readonly primary?: boolean;
  readonly textScale?: number;
  /** 可选图标名（图集内），缺省或素材缺失时不画图标。 */
  readonly icon?: string;
  /**
   * 长按（≥ LONG_PRESS_MS）时打开详情，不再当成点按。术签只写名字，细节在这里看。
   * 不传时长按仍算点按。
   */
  readonly onHold?: () => void;
}

/**
 * 最小按钮。有 UI 贴图皮肤时用 9-slice Sprite（primary/normal/disabled 三态）+ 可选图标；
 * 否则回退到 token 驱动的 Graphics 画法，与素材接入前一致。
 * 热区低于 44×44 直接抛错；禁用必须带 disabledReason。
 */
export function makeButton(parent: Node, opts: ButtonOptions, onTap?: () => void): Node {
  assertHitArea({ width: opts.width, height: opts.height }, opts.action.id);
  if (!opts.action.enabled && !opts.action.disabledReason) {
    throw new Error(`button ${opts.action.id} is disabled without a disabledReason`);
  }

  const node = new Node(`button-${opts.action.id}`);
  node.layer = parent.layer;
  parent.addChild(node);
  const transform = node.addComponent(UITransform);
  transform.setContentSize(Math.max(opts.width, MIN_HIT_SIZE), Math.max(opts.height, MIN_HIT_SIZE));
  node.setPosition(opts.x, opts.y, 0);

  // 只有两种按钮：主行动（朱砂）和普通（宣纸）。禁用 = 普通态降不透明度，不是第三种画法。
  const vermilion = opts.primary === true && opts.action.enabled;
  const skinName = vermilion ? "btn_primary" : "btn_normal";
  const frame = UiSkin.shared().getFrame(skinName);
  if (frame) {
    const sprite = node.addComponent(Sprite);
    sprite.spriteFrame = frame;
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    UiSkin.shared().applySlice(sprite, skinName);
    // 赋 spriteFrame 会把节点重设成贴图原尺寸，CUSTOM 之后再把按钮尺寸设回来。
    transform.setContentSize(Math.max(opts.width, MIN_HIT_SIZE), Math.max(opts.height, MIN_HIT_SIZE));
  } else {
    // 回退：水墨程序化画法。朱砂按钮像一方印（实心、同色边）；普通按钮是宣纸签条：
    // 浅纸底，上下两道浓墨横线（上细下粗，像毛笔起收笔），左右只留淡墨短竖，不画网页式的均匀灰框。
    const half = { w: opts.width / 2, h: opts.height / 2 };
    const g = node.addComponent(Graphics);
    g.roundRect(-half.w, -half.h, opts.width, opts.height, RADIUS.control);
    g.fillColor = vermilion ? color(COLOR.accent) : color(COLOR.panel, 235);
    g.fill();
    if (vermilion) {
      g.roundRect(-half.w, -half.h, opts.width, opts.height, RADIUS.control);
      g.strokeColor = shade(COLOR.accent, 0.78);
      g.lineWidth = SPACE.xs / 2;
      g.stroke();
    } else {
      const inset = RADIUS.control;
      g.strokeColor = color(COLOR.ink, 200);
      g.lineWidth = 2;
      g.moveTo(-half.w + inset, half.h);
      g.lineTo(half.w - inset, half.h);
      g.stroke();
      g.lineWidth = 3;
      g.moveTo(-half.w + inset, -half.h);
      g.lineTo(half.w - inset, -half.h);
      g.stroke();
      g.strokeColor = color(COLOR.edge, 150);
      g.lineWidth = 1.5;
      g.moveTo(-half.w, half.h * 0.5);
      g.lineTo(-half.w, -half.h * 0.5);
      g.moveTo(half.w, half.h * 0.5);
      g.lineTo(half.w, -half.h * 0.5);
      g.stroke();
    }
  }
  if (!opts.action.enabled) {
    node.addComponent(UIOpacity).opacity = 140;
  }

  // 当前项：不是禁用。满不透明度 + 一道朱砂细边，一眼看出"这条正被选中"，
  // 再点一次就是重选一次（列表壳照常下发同一个 action id）。
  if (opts.action.selected) {
    const ring = new Node("selected");
    ring.layer = node.layer;
    node.addChild(ring);
    const ringGraphics = ring.addComponent(Graphics);
    ringGraphics.roundRect(-opts.width / 2, -opts.height / 2, opts.width, opts.height, RADIUS.control);
    ringGraphics.strokeColor = color(COLOR.accent);
    ringGraphics.lineWidth = SELECTED_BORDER;
    ringGraphics.stroke();
  }

  // 可选图标（有素材才画）
  let labelX = 0;
  if (opts.icon) {
    const iconFrame = UiSkin.shared().getFrame(opts.icon);
    if (iconFrame) {
      const iconNode = new Node("icon");
      iconNode.layer = parent.layer;
      node.addChild(iconNode);
      const iconSize = Math.min(opts.height - SPACE.sm, TYPE.title * 1.2);
      const iconTransform = iconNode.addComponent(UITransform);
      const iconSprite = iconNode.addComponent(Sprite);
      iconSprite.spriteFrame = iconFrame;
      iconSprite.sizeMode = Sprite.SizeMode.CUSTOM;
      // 先赋图再定尺寸：否则 256×256 的图标原尺寸会盖掉这里的尺寸。
      iconTransform.setContentSize(iconSize, iconSize);
      iconNode.setPosition(-opts.width / 2 + iconSize / 2 + SPACE.md, 0, 0);
      labelX = iconSize / 2;
    }
  }

  const labelNode = new Node("label");
  labelNode.layer = parent.layer;
  node.addChild(labelNode);
  labelNode.addComponent(UITransform);
  // 相性记号占右边一小块，名字往左让出位置，不和箭头叠在一起。
  const markText = opts.action.enabled && hasMark(opts.action.mark) ? MATCH_MARK[opts.action.mark] : "";
  const markWidth = markText ? TYPE.body * (opts.textScale ?? 1) : 0;
  labelNode.setPosition(labelX - markWidth / 2, 0, 0);
  const label = labelNode.addComponent(Label);
  // 禁用原因：换行 + 自适应高度，不再把一整句缩成一行看不清的小字。
  // 一行放不下时按行高往下长（宁可压出按钮框也不缩字）；
  // 列表行把 showReason 关掉，同一句原因不会在每行重复。
  const reasonFont = TYPE.caption * (opts.textScale ?? 1);
  const reasonText = opts.action.enabled || opts.showReason === false ? "" : (opts.action.disabledReason ?? "");
  label.string = opts.action.label;
  label.fontSize = TYPE.body * (opts.textScale ?? 1);
  label.lineHeight = label.fontSize * TYPE.lineHeightRatio;
  if (reasonText) {
    labelNode.setPosition(labelX, opts.height * 0.18, 0);
    const reasonWidth = opts.width - SPACE.md;
    const reasonNode = new Node("reason");
    reasonNode.layer = parent.layer;
    node.addChild(reasonNode);
    const reasonTransform = reasonNode.addComponent(UITransform);
    // 顶边对齐：RESIZE_HEIGHT 从顶往下长，标题那行不会被原因挤歪。
    reasonTransform.setAnchorPoint(0.5, 1);
    reasonTransform.setContentSize(reasonWidth, reasonFont * TYPE.lineHeightRatio);
    reasonNode.setPosition(labelX, -opts.height * 0.5 + SPACE.xs, 0);
    const reasonLabel = reasonNode.addComponent(Label);
    reasonLabel.string = reasonText;
    reasonLabel.fontSize = reasonFont;
    reasonLabel.lineHeight = reasonFont * TYPE.lineHeightRatio;
    reasonLabel.color = color(COLOR.muted);
    reasonLabel.horizontalAlign = Label.HorizontalAlign.CENTER;
    reasonLabel.verticalAlign = Label.VerticalAlign.TOP;
    reasonLabel.overflow = Label.Overflow.RESIZE_HEIGHT;
    reasonLabel.enableWrapText = true;
    applyUiFont(reasonLabel);
  }
  // 朱砂底配宣纸色字（墨字压朱砂只有 2.29:1），其余墨字；禁用淡墨。
  label.color = vermilion ? color(COLOR.paper) : color(COLOR.ink);
  label.horizontalAlign = Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  applyUiFont(label);

  // 相性记号：克制绿 ↑、受制红 ↓。只有颜色和箭头，不往按钮上再塞四个字。
  if (markText && opts.action.mark) {
    const markNode = new Node("match-mark");
    markNode.layer = parent.layer;
    node.addChild(markNode);
    markNode.addComponent(UITransform);
    markNode.setPosition(opts.width / 2 - SPACE.md - markWidth / 2, 0, 0);
    const mark = markNode.addComponent(Label);
    mark.string = markText;
    mark.fontSize = TYPE.body * (opts.textScale ?? 1);
    mark.lineHeight = mark.fontSize * TYPE.lineHeightRatio;
    // 朱砂底上再用赭朱记号就看不见了：主行动（选中术）的记号改用宣纸色，靠箭头形状读。
    const token = vermilion ? COLOR.paper : matchColor(opts.action.mark);
    mark.color = color(token);
    mark.horizontalAlign = Label.HorizontalAlign.CENTER;
    mark.verticalAlign = Label.VerticalAlign.CENTER;
    applyUiFont(mark);
  }

  // 能点，或者能长按看详情（用尽的术也能长按看数值）。
  const tappable = onTap !== undefined && opts.action.enabled;
  if (tappable || opts.onHold) {
    // 按住 ≥ LONG_PRESS_MS 开详情，松开不再当成点按（否则长按查看会顺手把术放出去）。
    let pressStart = 0;
    let holdTimer: ReturnType<typeof setTimeout> | null = null;
    let holdOpened = false;
    const clearHold = (): void => {
      if (holdTimer !== null) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };
    const openHold = (): void => {
      holdTimer = null;
      holdOpened = true;
      opts.onHold?.();
    };
    node.on(
      Node.EventType.TOUCH_START,
      () => {
        scaleTo(node, PRESS_SCALE, PRESS_IN_SEC);
        pressStart = Date.now();
        holdOpened = false;
        clearHold();
        if (opts.onHold) {
          holdTimer = setTimeout(openHold, LONG_PRESS_MS);
        }
      },
      node,
    );
    node.on(
      Node.EventType.TOUCH_CANCEL,
      () => {
        clearHold();
        scaleTo(node, 1, PRESS_OUT_SEC);
      },
      node,
    );
    node.on(
      Node.EventType.TOUCH_END,
      (event?: EventTouch) => {
        clearHold();
        scaleTo(node, 1, PRESS_OUT_SEC);
        if (pressKind(Date.now() - pressStart) === "hold") {
          // 计时器被系统节流没开成详情时，在这里补上；总之这一下不是点按。
          if (!holdOpened) {
            opts.onHold?.();
          }
          holdOpened = false;
          return;
        }
        if (!tappable) {
          return;
        }
        if (!inkFxReduceMotion()) {
          const ui = event?.getUILocation?.();
          const local = ui
            ? transform.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0))
            : new Vec3(0, 0, 0);
          playInkSplash(node, {
            x: local.x,
            y: local.y,
            size: INK_FX.dotSize,
            seconds: INK_FX.dotSeconds,
            alpha: INK_FX.dotAlpha,
          });
        }
        onTap?.();
      },
      node,
    );
    // 卸载时不能把计时器留到节点销毁之后。
    node.on(Node.EventType.NODE_DESTROYED, clearHold, node);
  }
  return node;
}
