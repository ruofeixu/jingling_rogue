import { Node, UITransform } from "cc";
import { SPACE, type ScreenModel, type Viewport } from "../../vendor/jinglingPresentation";
import { ListView, type ListActionHit } from "../ui/ListView.ts";
import { playSealEcho, stopSealEcho, type SealEchoPoint } from "../ui/SealFx.ts";

export interface OverlayRenderOptions {
  readonly viewport: Viewport;
  readonly textScale?: number;
  /** 减少动效：收契回声直接跳过，点了立刻下发。 */
  readonly reduceMotion?: boolean;
  readonly onAction?: (actionId: string) => void;
}

/**
 * 战斗子界面共享 renderer。六个弹层都只是"列表 + 主行动 + 返回"，
 * 所以直接复用 U4 的列表壳；合法性与禁用原因全部来自 ScreenModel。
 *
 * 收契页（catch）额外把镇物投出去：从按下的那颗按钮飞向对手应在的位置，
 * 摇晃完才下发 catch.confirm。时长全取 core 的 CATCH_FX，减少动效不投。
 */
export class OverlayScreen {
  private readonly list = new ListView();
  private sealToken: Node | null = null;

  mount(parent: Node, model: ScreenModel, opts: OverlayRenderOptions): Node {
    const reduceMotion = opts.reduceMotion === true;
    return this.list.mount(parent, model, {
      viewport: opts.viewport,
      textScale: opts.textScale,
      onAction: opts.onAction,
      maxRows: 6,
      ...(model.screenId === "catch" && opts.onAction
        ? {
            beforeAction: (hit: ListActionHit) => {
              if (!hit.actionId.endsWith(".confirm")) {
                return false;
              }
              if (this.sealToken?.isValid) {
                // 正在飞：吞掉这次点击，等落定那一回调再下发，不重复。
                return true;
              }
              // 收契页没有立绘：落点取列表面板上缘中间，读起来像扔向对面。
              const height = hit.parent.getComponent(UITransform)?.contentSize.height ?? 0;
              const target: SealEchoPoint = { x: 0, y: height / 2 - SPACE.lg };
              const token = playSealEcho(hit.parent, {
                from: { x: hit.x, y: hit.y },
                to: target,
                caught: null,
                reduceMotion,
                onSettle: () => opts.onAction?.(hit.actionId),
              });
              if (!token) {
                return false;
              }
              this.sealToken = token;
              return true;
            },
          }
        : {}),
    });
  }

  unmount(): void {
    stopSealEcho([this.sealToken]);
    this.sealToken = null;
    this.list.unmount();
  }

  isMounted(): boolean {
    return this.list.isMounted();
  }
}
