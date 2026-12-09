/**
 * 打中有回声的时长表（秒）。渲染层只读这里，不再各写一份数字。
 * 闪白两段、扑击两段都落在手感规格的 0.15–0.45 秒带里；抖动与压扁只是挨打那一侧的
 * 细节，合起来不超过扑击全长，免得两边动作各走各的。
 */
export const HIT_FX = {
  /** 闪白最亮的第一段（秒）。 */
  flashDim: 0.08,
  /** 闪白全长（秒）；第二段是 flashEnd - flashDim。 */
  flashEnd: 0.26,
  /** 出手扑击去程（秒）。 */
  lungeOut: 0.12,
  /** 出手扑击回程（秒）。 */
  lungeBack: 0.16,
  /** 挨打抖动每一步（秒）：左右各一步。 */
  shakeStep: 0.05,
  /** 挨打抖完收回原位、压扁回弹的总时长（秒）。 */
  squash: 0.12,
  /** 倒下：向下沉并收起来的总时长（秒）。比 squash 长，读起来是倒下而不是眨眼。 */
  collapse: 0.32,
} as const;

export function hitFxDuration(): number {
  return HIT_FX.flashEnd;
}
