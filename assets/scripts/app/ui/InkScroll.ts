import { Color, Graphics, Node, Tween, UIOpacity, UITransform, Vec3, tween } from "cc";
import { COLOR, MOTION, SCROLL_FX, motionDurationMs } from "../../vendor/jinglingPresentation";

/**
 * 画卷换页（负责人 2026-12-09：整页 1.4 秒洗墨太硬）。
 *
 * 不再每页盖一层全屏洗墨：旧画面向左滑出、新画面从右侧跟进，两页像同一幅长卷的
 * 两段，横向平移过去。接缝上挂一条窄墨边（Graphics 画的几道竖笔，不是全屏 shader），
 * 滑完一起收掉。时长只读 `SCROLL_FX.seconds`（0.45–0.6 秒），减少动效改成
 * ≤150ms 的交叉淡入（`MOTION.reducedMaxMs`）。
 */
export interface HandscrollOptions {
  /** 设计像素宽度，决定平移距离。 */
  readonly width: number;
  /** 设计像素高度，接缝墨边按它铺满。 */
  readonly height: number;
  /** forward：新页从右侧来（默认）；back：从左侧来（返回）。 */
  readonly direction?: "forward" | "back";
  readonly reduceMotion?: boolean;
  /** 滑完（或淡入完）回调：调用方在这里销毁旧页、卸载旧渲染器。 */
  readonly onDone?: () => void;
}

/** 横移全长（秒）。减少动效压到 reducedMaxMs 以内。 */
export function handscrollSeconds(reduceMotion = false): number {
  return motionDurationMs(SCROLL_FX.seconds * 1000, reduceMotion) / 1000;
}

/** 接缝墨边：竖着几道粗细不一的墨线，边缘最浓，像画卷的起笔。 */
function makeSeam(parent: Node, width: number, height: number): Node {
  const seam = new Node("handscroll-seam");
  seam.layer = parent.layer;
  parent.addChild(seam);
  seam.addComponent(UITransform).setContentSize(width, height * 2);
  const g = seam.addComponent(Graphics);
  const half = width / 2;
  g.rect(-half, -height, width, height * 2);
  g.fillColor = new Color(COLOR.ink[0], COLOR.ink[1], COLOR.ink[2], SCROLL_FX.seamAlpha);
  g.fill();
  // 靠内一侧再压一道更淡的墨，接缝不是一条直边。
  g.rect(-half, -height, width * 0.4, height * 2);
  g.fillColor = new Color(COLOR.ink[0], COLOR.ink[1], COLOR.ink[2], Math.round(SCROLL_FX.seamAlpha * 0.4));
  g.fill();
  return seam;
}

/** 换页期间盖在旧页上的一层吃点击的纸：滑出去的半秒里旧页不能再被点到。 */
function shieldOutgoing(outgoing: Node, width: number, height: number): void {
  const shield = new Node("handscroll-shield");
  shield.layer = outgoing.layer;
  outgoing.addChild(shield);
  shield.addComponent(UITransform).setContentSize(width, height);
  const swallow = (): void => {};
  shield.on(Node.EventType.TOUCH_START, swallow, shield);
  shield.on(Node.EventType.TOUCH_END, swallow, shield);
  shield.on(Node.EventType.TOUCH_CANCEL, swallow, shield);
}

/**
 * 播一次画卷换页。两页都必须是 parent 的子节点、局部坐标都在原点。
 * 返回接缝墨边节点（调用方可以提前销毁）；减少动效时返回淡入用的接缝节点（同样会被收掉）。
 */
export function playHandscroll(
  parent: Node,
  outgoing: Node,
  incoming: Node,
  opts: HandscrollOptions,
): Node | null {
  const reduceMotion = opts.reduceMotion === true;
  const seconds = handscrollSeconds(reduceMotion);
  shieldOutgoing(outgoing, opts.width, opts.height);
  const seam = makeSeam(parent, SCROLL_FX.seamWidth, opts.height);
  const seamFade = seam.addComponent(UIOpacity);
  seamFade.opacity = 255;

  if (reduceMotion) {
    // 减少动效：不横移，交叉淡入不超过 150ms。
    incoming.setPosition(0, incoming.position.y, incoming.position.z);
    const fade = incoming.getComponent(UIOpacity) ?? incoming.addComponent(UIOpacity);
    fade.opacity = 0;
    seamFade.opacity = 0;
    tween(fade)
      .to(seconds, { opacity: 255 })
      .call(() => {
        if (seam.isValid) {
          seam.destroy();
        }
        opts.onDone?.();
      })
      .start();
    return seam;
  }

  const dir = opts.direction === "back" ? -1 : 1;
  const width = opts.width;
  const startX = dir * width;
  const endX = -dir * width;
  const y = incoming.position.y;
  const z = incoming.position.z;
  incoming.setPosition(startX, y, z);
  const outY = outgoing.position.y;
  const outZ = outgoing.position.z;

  const state = { progress: 0 };
  const apply = (): void => {
    const p = state.progress;
    incoming.setPosition(startX * (1 - p), y, z);
    outgoing.setPosition(endX * p, outY, outZ);
    // 墨边贴着新页的前沿走，像画卷正在展开的那道边。
    seam.setPosition(incoming.position.x - (dir * width) / 2, 0, 0);
    // 最后三成淡掉，滑完不留一条竖线。
    const fadeOut = Math.max(0, p - 0.7) / 0.3;
    seamFade.opacity = Math.round(255 * (1 - fadeOut));
  };
  apply();

  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) {
      return;
    }
    cleaned = true;
    Tween.stopAllByTarget(state);
  };
  tween(state)
    .to(seconds, { progress: 1 }, { onUpdate: apply })
    .call(() => {
      cleanup();
      if (seam.isValid) {
        seam.destroy();
      }
      opts.onDone?.();
    })
    .start();
  seam.on(Node.EventType.NODE_DESTROYED, cleanup);
  return seam;
}

/** 提前收掉换页：停 tween 再销毁接缝，避免换页回调在已经重挂之后再跑一次。 */
export function stopHandscroll(nodes: readonly (Node | null)[]): void {
  for (const node of nodes) {
    if (node && node.isValid) {
      Tween.stopAllByTarget(node);
      node.destroy();
    }
  }
}
