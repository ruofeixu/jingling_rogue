import { Node, Sprite, Tween, UITransform, Vec4, tween } from "cc";
import { COLOR, INK_FX, type Rgb } from "../../vendor/jinglingPresentation";
import { getWhiteFrame } from "./InkWash.ts";
import { UiSkin } from "./UiSkin.ts";

let reduceMotion = false;

/** 壳层把账号「少动效」同步过来；溅墨和按钮墨点都读这里。 */
export function setInkFxReduceMotion(on: boolean): void {
  reduceMotion = on;
}

export function inkFxReduceMotion(): boolean {
  return reduceMotion;
}

export interface InkSplashOptions {
  /** 溅墨中心（相对 parent）。 */
  readonly x: number;
  readonly y: number;
  /** 方形边长。溅开半径约占边长 27%，墨滴飞到 40% 左右。 */
  readonly size: number;
  /** 墨色令牌；缺省浓墨。 */
  readonly tone?: Rgb;
  readonly seed?: number;
  /** 覆盖默认受击时长；按钮墨点用更短的 INK_FX.dotSeconds。 */
  readonly seconds?: number;
  /** 覆盖默认受击浓度。 */
  readonly alpha?: number;
}

function toVec(token: Rgb, alpha: number): Vec4 {
  return new Vec4(token[0] / 255, token[1] / 255, token[2] / 255, alpha);
}

const live: Node[] = [];

function dropSplash(node: Node): void {
  const index = live.indexOf(node);
  if (index >= 0) {
    live.splice(index, 1);
  }
}

function retainSplash(node: Node): void {
  live.push(node);
  while (live.length > INK_FX.maxLive) {
    const oldest = live.shift();
    if (oldest?.isValid) {
      oldest.removeFromParent();
      oldest.destroy();
    }
  }
}

/**
 * 在 parent 上溅一团墨。返回节点；没有 shader 素材时返回 null，掉血闪白照常播。
 * 节点没有输入监听，不挡点击；播完自己销毁。
 */
export function playInkSplash(parent: Node, opts: InkSplashOptions): Node | null {
  const material = UiSkin.shared().getInkSplashMaterial();
  if (!material) {
    return null;
  }

  const node = new Node("ink-splash");
  node.layer = parent.layer;
  parent.addChild(node);
  node.setPosition(opts.x, opts.y, 0);
  const transform = node.addComponent(UITransform);
  transform.setContentSize(opts.size, opts.size);
  // 溅墨只是一层画，不能抢走底下按钮的点击。
  transform.hitTest = () => false;

  const sprite = node.addComponent(Sprite);
  sprite.spriteFrame = getWhiteFrame();
  sprite.sizeMode = Sprite.SizeMode.CUSTOM;
  sprite.customMaterial = material;
  transform.setContentSize(opts.size, opts.size);

  const instance = sprite.getMaterialInstance(0);
  const seed = opts.seed ?? Math.floor(Math.random() * 1000);
  const apply = (progress: number): void => {
    instance?.setProperty("inkParams", new Vec4(progress, seed, 0, 0));
  };
  instance?.setProperty("inkColor", toVec(opts.tone ?? COLOR.ink, opts.alpha ?? INK_FX.splashAlpha));
  apply(0);
  retainSplash(node);

  const state = { progress: 0 };
  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) {
      return;
    }
    cleaned = true;
    dropSplash(node);
    Tween.stopAllByTarget(state);
    material.destroy();
  };
  tween(state)
    .to(opts.seconds ?? INK_FX.splashSeconds, { progress: 1 }, { onUpdate: () => apply(state.progress) })
    .call(() => {
      cleanup();
      if (node.isValid) {
        node.removeFromParent();
        node.destroy();
      }
    })
    .start();
  node.on(Node.EventType.NODE_DESTROYED, cleanup);
  return node;
}
