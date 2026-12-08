/**
 * 文本预估排版：只算"这段字在这个宽度下大概几行"，不创建节点、不读设备。
 * 用途是列表副文案预留高度：字号抬到 28 之后，靠引擎自动换行会把说明挤成两三行看不清，
 * 所以先按 token 字号估行数，再决定要留几行高。
 */

/** 中日韩字（含全角标点）按 1em，其余字符（数字、拉丁字母、空格）按 0.55em 估宽。 */
function charUnits(text: string): number {
  let units = 0;
  for (const char of text) {
    units += /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(char) ? 1 : 0.55;
  }
  return units;
}

/** 这段字在给定宽度、字号下大概占几行（空串算 0 行，非空至少 1 行）。 */
export function estimateTextLines(text: string, width: number, fontSize: number): number {
  if (!text) {
    return 0;
  }
  return Math.max(1, Math.ceil((charUnits(text) * fontSize) / Math.max(1, width)));
}

/**
 * 列表副文案拆成最多两行：第一行放计数，其余用「 • 」合成第二行。
 * 三四种信息挤在一段自动换行里最难看，拆开后每行各自估高、各自换行。
 */
export function splitSubcopy(lines: readonly string[]): string[] {
  if (lines.length === 0) {
    return [];
  }
  if (lines.length === 1) {
    return [lines[0] as string];
  }
  return [lines[0] as string, lines.slice(1).join(" • ")];
}
