/** Mini-game / preview host APIs used by assets/scripts/app. */
interface Console {
  log(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}
declare const console: Console;
declare function setTimeout(handler: () => void, timeout?: number): number;
declare function clearTimeout(id: number): void;
