import { DiagnosticsView } from "./DiagnosticsView";
import { GalleryView } from "./GalleryView";
import { BattleScreen } from "./screens/BattleScreen";
import { LobbyScreen } from "./screens/LobbyScreen";
import { ModeScreen } from "./screens/ModeScreen";
import { OutcomeScreen } from "./screens/OutcomeScreen";
import { OverlayScreen } from "./screens/OverlayScreen";
import { ProgressScreen } from "./screens/ProgressScreen";
import { StarterScreen } from "./screens/StarterScreen";
import { TitleScreen } from "./screens/TitleScreen";

/**
 * 一整套页面渲染器。壳层持两套（A/B），画卷换页时旧页留在旧池里继续显示，
 * 新页用另一个池挂上去；滑完才把旧池卸载。同一套池里每种页面仍只有一个实例，
 * 所以战斗的血条缓降记忆（lastRatio）不会因为换页丢掉。
 */
export class PageRenderers {
  readonly diagnostics = new DiagnosticsView();
  readonly gallery = new GalleryView();
  readonly title = new TitleScreen();
  readonly mode = new ModeScreen();
  readonly lobby = new LobbyScreen();
  readonly starter = new StarterScreen();
  readonly battle = new BattleScreen();
  readonly overlay = new OverlayScreen();
  readonly progress = new ProgressScreen();
  readonly outcome = new OutcomeScreen();

  unmountAll(): void {
    this.diagnostics.unmount();
    this.gallery.unmount();
    this.title.unmount();
    this.mode.unmount();
    this.lobby.unmount();
    this.starter.unmount();
    this.battle.unmount();
    this.overlay.unmount();
    this.progress.unmount();
    this.outcome.unmount();
  }
}
