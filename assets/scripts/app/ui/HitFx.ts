import { Node, Tween, Vec3, tween } from "cc";
import { HIT_FX } from "../../vendor/jinglingCore";
import { motionDurationMs } from "../../vendor/jinglingPresentation";

/**
 * 打中有回声：出手方扑击、挨打方抖动＋压扁回弹。
 * 时长全部来自 core 的 HIT_FX（秒），减少动效时过 motionDurationMs 压到上限以内；
 * 倍速只缩短播放，不改战况。
 */
const LUNGE_X = 40;
const LUNGE_Y = 28;
const SHAKE_X = 12;
const SQUASH_X = 0.92;
const SQUASH_Y = 1.06;

/** 秒：core 给秒，motionDurationMs 收毫秒；倍速（1 / 1.5 / 2）整体缩短。 */
function seconds(secondsAtSpeed1: number, reduceMotion: boolean, speed: number): number {
  return motionDurationMs(secondsAtSpeed1 * 1000, reduceMotion) / 1000 / Math.max(1, speed);
}

/** 出手扑击：朝对手方向推出去再收回。我方可朝右，敌方朝左。 */
export function lungeFighter(node: Node, towardFoe: boolean, reduceMotion: boolean, speed = 1): void {
  const { x, y, z } = node.position;
  const dx = towardFoe ? LUNGE_X : -LUNGE_X;
  const dy = towardFoe ? LUNGE_Y : -LUNGE_Y;
  tween(node)
    .to(seconds(HIT_FX.lungeOut, reduceMotion, speed), { position: new Vec3(x + dx, y + dy, z) })
    .to(seconds(HIT_FX.lungeBack, reduceMotion, speed), { position: new Vec3(x, y, z) })
    .start();
}

/**
 * 挨打：先被撞歪，再压扁一下回弹。位置与缩放放进同一条 tween，
 * 两条 tween 打同一节点会互相 stop，动作就断了。立绘翻转时 scale.x 为负，按原符号缩放。
 */
export function shakeAndSquash(node: Node, reduceMotion: boolean, speed = 1): void {
  const { x, y, z } = node.position;
  const sx = node.scale.x;
  const sy = node.scale.y;
  const step = seconds(HIT_FX.shakeStep, reduceMotion, speed);
  tween(node)
    .to(step, { position: new Vec3(x + SHAKE_X, y, z), scale: new Vec3(sx * SQUASH_X, sy * SQUASH_Y, 1) })
    .to(step, { position: new Vec3(x - SHAKE_X * 0.8, y, z), scale: new Vec3(sx * 1.02, sy * 0.98, 1) })
    .to(seconds(HIT_FX.squash, reduceMotion, speed), { position: new Vec3(x, y, z), scale: new Vec3(sx, sy, 1) })
    .start();
}

/** 卸载（或换一帧）时收掉仍在跑的节点动作，免得 tween 追着已销毁的节点走。 */
export function stopFighterFx(nodes: readonly (Node | null)[]): void {
  for (const node of nodes) {
    if (node && node.isValid) {
      Tween.stopAllByTarget(node);
    }
  }
}

/**
 * 待机呼吸：立绘慢慢一呼一吸。只 tween 缩放，不加新帧、不引骨骼动画，也不改 hit 那套时长。
 * 一条来回要两秒多，故意远长于受击回声，读起来像活着而不是在抖。
 * 「减少动效」直接不呼吸（返回 false），调用方不用自己判断。
 */
const BREATH_SECONDS = 2.4;
const BREATH_SQUASH_X = 0.99;
const BREATH_STRETCH_Y = 1.03;

/**
 * 给立绘节点挂呼吸。phase 秒用于错开两只的相位，免得同屏搏动像节拍器。
 * 用独立子节点承载（BattleScreen 的 breath 节点），这样受击的位置/缩放 tween 不会和它抢同一个 target。
 */
export function idleBreath(node: Node, reduceMotion: boolean, phase = 0): boolean {
  if (reduceMotion) {
    return false;
  }
  const sx = node.scale.x;
  const sy = node.scale.y;
  const half = BREATH_SECONDS / 2;
  const cycle = () => {
    if (!node.isValid) {
      return;
    }
    tween(node)
      .to(half, { scale: new Vec3(sx * BREATH_SQUASH_X, sy * BREATH_STRETCH_Y, 1) }, { easing: "sineInOut" })
      .to(half, { scale: new Vec3(sx, sy, 1) }, { easing: "sineInOut" })
      .union()
      .repeatForever()
      .start();
  };
  if (phase <= 0) {
    cycle();
    return true;
  }
  tween(node)
    .delay(phase)
    .call(cycle)
    .start();
  return true;
}

/** 收掉呼吸（卸载、换人、倒下时）。 */
export function stopIdleBreath(nodes: readonly (Node | null)[]): void {
  stopFighterFx(nodes);
}

/**
 * 倒下：立绘向下沉一点并慢慢收起，代替原来“原地不动”。时长读 core 的 `HIT_FX.squash`，
 * 不另写数字；减少动效时只收不沉。
 */
const KO_DROP = 28;
const KO_SHRINK = 0.82;

export function collapseFighter(node: Node, reduceMotion: boolean, speed = 1): void {
  const { x, y, z } = node.position;
  const sx = node.scale.x;
  const sy = node.scale.y;
  const secondsHere = seconds(HIT_FX.squash, reduceMotion, speed);
  tween(node)
    .to(secondsHere, {
      position: new Vec3(x, reduceMotion ? y : y - KO_DROP, z),
      scale: new Vec3(sx * KO_SHRINK, sy * KO_SHRINK, 1),
    })
    .start();
}
