/**
 * 收契回声（投镇物 → 晃两下 → 落定/漏出）的时长表，单位秒。
 * 渲染层（SealFx / Boot / paint）只读这里，不各写一份数字。
 *
 * 2026-12-09 收紧：负责人要完整玩一局，原来 1.28 秒的落定太拖；
 * 投出 0.22、摇晃 0.38、落定 0.20，合计 0.80 秒，每个动作仍看得清。
 */
export const CATCH_FX = {
  throwEnd: 0.22,
  wobbleEnd: 0.6,
  settleEnd: 0.8,
} as const;

export type CatchFxPhase = "throw" | "wobble" | "caught" | "broke";

export function catchFxPhase(t: number, caught: boolean): CatchFxPhase {
  if (t < CATCH_FX.throwEnd) {
    return "throw";
  }
  if (t < CATCH_FX.wobbleEnd) {
    return "wobble";
  }
  return caught ? "caught" : "broke";
}

export function catchFxDuration(): number {
  return CATCH_FX.settleEnd;
}
