import { Color, Graphics, Node, Tween, UITransform, Vec3, tween } from "cc";
import { CATCH_FX, catchFxDuration, catchFxPhase } from "../../vendor/jinglingCore";
import { COLOR, SPACE, type Rgb } from "../../vendor/jinglingPresentation";

/**
 * 收契 / KO 的镇物回声。从旧 Boot 的 `playSealFx` 移植到发货路径：
 * 镇物从按下处飞出 → 落在对手身上晃两下 → 落定。时长只读 core 的 `CATCH_FX`，
 * 渲染层不写死数字。减少动效不投：直接返回 null，由调用方立刻下发命令。
 */
const DEFAULT_SIZE = SPACE.xl * 2;
const WOBBLE_DEGREES = 18;
/** 摇完先停一拍再落定：负责人试玩说镇物飞过去一闪就没，看不清在晃。 */
const WOBBLE_HOLD = 0.04;

export interface SealEchoPoint {
  readonly x: number;
  readonly y: number;
}

export interface SealEchoOptions {
  /** 起点（按下那颗按钮的位置，按 parent 的局部坐标）。 */
  readonly from: SealEchoPoint;
  /** 落点（对手立绘或对手名牌，按 parent 的局部坐标）。 */
  readonly to: SealEchoPoint;
  /**
   * 判定：true 命中、false 挣脱、null 未知（发货路径在按下时还不知道结果）。
   * 未知时只播「投出—摇晃—淡开」，结果由落地后的战况写。
   */
  readonly caught?: boolean | null;
  readonly reduceMotion?: boolean;
  readonly size?: number;
  /** 真的播过回声才会在落定时回调；减少动效时不会调，调用方直接下发。 */
  readonly onSettle?: () => void;
}

function color(token: Rgb, alpha = 255): Color {
  return new Color(token[0], token[1], token[2], alpha);
}

/** 回声全长（秒）。减少动效算 0，方便调用方判断要不要等。 */
export function sealEchoSeconds(reduceMotion = false): number {
  return reduceMotion ? 0 : catchFxDuration();
}

/** 落定那一刻的判定阶段，直接复用 core 的 `catchFxPhase`，渲染层不再自定时间点。 */
export function sealEchoVerdict(caught?: boolean | null) {
  return catchFxPhase(CATCH_FX.wobbleEnd, caught === true);
}

/** 镇物本身：一枚朱砂描边的椭圆印。不烘焙垫底、不用新图集帧。 */
function makeSealToken(parent: Node, x: number, y: number, size: number): Node {
  const node = new Node("seal-token");
  node.layer = parent.layer;
  parent.addChild(node);
  node.addComponent(UITransform).setContentSize(size, size);
  node.setPosition(x, y, 0);
  const ring = node.addComponent(Graphics);
  ring.ellipse(0, 0, size * 0.42, size * 0.5);
  ring.fillColor = color(COLOR.paper, 240);
  ring.fill();
  ring.ellipse(0, 0, size * 0.42, size * 0.5);
  ring.strokeColor = color(COLOR.accent, 255);
  ring.lineWidth = SPACE.xs / 2;
  ring.stroke();
  ring.circle(0, 0, size * 0.12);
  ring.fillColor = color(COLOR.ink, 210);
  ring.fill();
  return node;
}

/**
 * 播一次镇物回声。返回回声节点；减少动效时返回 null 且不回调，调用方应立刻下发命令。
 */
export function playSealEcho(parent: Node, opts: SealEchoOptions): Node | null {
  if (opts.reduceMotion === true) {
    return null;
  }
  const size = opts.size ?? DEFAULT_SIZE;
  const token = makeSealToken(parent, opts.from.x, opts.from.y, size);
  const wobbleStep = (CATCH_FX.wobbleEnd - CATCH_FX.throwEnd) / 2;
  const settle = catchFxDuration() - CATCH_FX.wobbleEnd;
  const shrink = opts.caught === false || opts.caught === null;

  tween(token)
    .to(CATCH_FX.throwEnd, { position: new Vec3(opts.to.x, opts.to.y, 0), scale: new Vec3(0.86, 0.86, 1) })
    // 摇晃：左右各偏一点点，像镇物在对手身上滚。
    .to(wobbleStep, { angle: WOBBLE_DEGREES })
    .to(wobbleStep, { angle: -WOBBLE_DEGREES })
    // 摇完停一拍再落定，让「晃了两下」真的看得见。
    .delay(WOBBLE_HOLD)
    // 落定：命中一侧鼓一下再收，挣脱或结果未知则缩掉；正好用 core 给的 settle 段时长。
    .call(() => {
      tween(token)
        .to(settle, { scale: new Vec3(shrink ? 0 : 1.24, shrink ? 0 : 1.24, 1) })
        .start();
    })
    .delay(settle)
    .call(() => {
      if (token.isValid) {
        token.destroy();
      }
      opts.onSettle?.();
    })
    .start();

  return token;
}

/**
 * 卸载时收掉仍在跑的镇物回声：先停 tween 再销毁。
 * 只销毁不停 tween 的话，落定那一下还会回调 onSettle，在已经换页之后又下发一次命令。
 */
export function stopSealEcho(nodes: readonly (Node | null)[]): void {
  for (const node of nodes) {
    if (node && node.isValid) {
      Tween.stopAllByTarget(node);
      node.destroy();
    }
  }
}
