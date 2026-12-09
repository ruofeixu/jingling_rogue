import { Color, Graphics, Node, Tween, UITransform, Vec3, tween } from "cc";
import { ART_FX, type Rgb } from "../../vendor/jinglingPresentation";
import { playInkSplash } from "./InkSplash.ts";

/**
 * 出术的起手拍子（负责人 2026-12-09：出术还是像点菜单）。
 * 确认后先有一道灵性色的墨线从己方飞向对手，落点溅一小团墨，落定才下发命令。
 * 时长只读 token 的 `ART_FX.castSeconds`（落在手感规格 0.15–0.45 秒带里），
 * 渲染层不写死数字；减少动效直接跳过（返回 null，调用方立刻下发）。
 * 不引 Spine、不加新帧，只用 Graphics 画一道墨。
 */
export interface ArtCastPoint {
  readonly x: number;
  readonly y: number;
}

export interface ArtCastOptions {
  /** 起点：己方立绘中心（按 parent 的局部坐标）。 */
  readonly from: ArtCastPoint;
  /** 落点：对手立绘中心。 */
  readonly to: ArtCastPoint;
  /** 灵性墨色，取自 `inkToneForAffinity`。 */
  readonly tone: Rgb;
  readonly reduceMotion?: boolean;
  /** 墨线落定后回调；真的播过才会调。 */
  readonly onSettle?: () => void;
}

function color(token: Rgb, alpha = 255): Color {
  return new Color(token[0], token[1], token[2], alpha);
}

/** 起手全长（秒）。减少动效算 0，调用方据此判断要不要等。 */
export function artCastSeconds(reduceMotion = false): number {
  return reduceMotion ? 0 : ART_FX.castSeconds;
}

/**
 * 播一次出术起手。返回墨线节点；减少动效时返回 null 且不回调，调用方应立刻下发命令。
 */
export function playArtCast(parent: Node, opts: ArtCastOptions): Node | null {
  if (opts.reduceMotion === true) {
    return null;
  }
  const node = new Node("art-cast");
  node.layer = parent.layer;
  parent.addChild(node);
  node.addComponent(UITransform).setContentSize(ART_FX.dashWidth * 3, ART_FX.dashWidth * 2);
  node.setPosition(opts.from.x, opts.from.y, 0);
  // 墨线顺着飞行方向躺平：一条前端粗、尾端散开的笔触。
  node.angle = (Math.atan2(opts.to.y - opts.from.y, opts.to.x - opts.from.x) * 180) / Math.PI;
  const ink = node.addComponent(Graphics);
  ink.ellipse(0, 0, ART_FX.dashWidth * 1.5, ART_FX.dashWidth * 0.42);
  ink.fillColor = color(opts.tone, 235);
  ink.fill();
  ink.ellipse(-ART_FX.dashWidth * 0.8, 0, ART_FX.dashWidth * 0.55, ART_FX.dashWidth * 0.28);
  ink.fillColor = color(opts.tone, 110);
  ink.fill();

  // 起手先在己方溅一小团墨，读起来是「从手里放出去」，不是凭空出现。
  playInkSplash(parent, {
    x: opts.from.x,
    y: opts.from.y,
    size: ART_FX.landSize * 0.6,
    tone: opts.tone,
  });

  tween(node)
    .to(ART_FX.castSeconds, { position: new Vec3(opts.to.x, opts.to.y, 0) }, { easing: "quadIn" })
    .call(() => {
      // 落点墨团与「打中」的溅墨同一个组件，只是更小一圈。
      playInkSplash(parent, {
        x: opts.to.x,
        y: opts.to.y,
        size: ART_FX.landSize,
        tone: opts.tone,
      });
      // 墨线飞完就收，不留一道停在对手身上的笔画。
      if (node.isValid) {
        node.removeFromParent();
        node.destroy();
      }
      opts.onSettle?.();
    })
    .start();
  return node;
}

/**
 * 卸载时收掉还在飞的墨线：先停 tween 再销毁，避免换页之后又回调 onSettle 下发一次命令。
 */
export function stopArtCast(nodes: readonly (Node | null)[]): void {
  for (const node of nodes) {
    if (node && node.isValid) {
      Tween.stopAllByTarget(node);
      node.destroy();
    }
  }
}
