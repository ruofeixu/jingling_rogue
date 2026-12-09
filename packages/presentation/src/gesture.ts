/**
 * 长按契约。负责人 2026-12-09：术签只写名字，长按再看详情。
 * 阈值放这里，renderer（Button）与测试读同一份；按住 ≥ LONG_PRESS_MS 松开算长按，
 * 不再当成点按——否则长按查看详情会顺手把术放出去。
 */
export const LONG_PRESS_MS = 400;

export type PressKind = "tap" | "hold";

/** 按下到松开的毫秒数 → 这一下是点按还是长按。 */
export function pressKind(heldMs: number): PressKind {
  return heldMs >= LONG_PRESS_MS ? "hold" : "tap";
}
