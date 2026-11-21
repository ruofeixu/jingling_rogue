import { EffectAsset, Label, Material, Sprite, SpriteFrame, Texture2D, TTFFont, assetManager, director, type AssetManager } from "cc";
import { UI_SKIN_READY_EVENT } from "./skin-event.ts";

/**
 * UI 贴图皮肤层。把"按名取 SpriteFrame + 9-slice 边距"集中在这里。
 *
 * 设计原则：**素材可选**。贴图 bundle 未提供 / 某张缺失时，getFrame 返回 null，
 * 调用方（Panel/Button）据此回退到现有 Graphics 画法，绝不因缺素材而崩或空白。
 * 素材一到（放进 ui-art bundle 并登记 9-slice 边距），无需改调用方即可生效。
 *
 * 约定见 docs/ui/design-mockups/asset-manifest.md 与 assets/ui-art/README。
 */

export interface SliceInsets {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** 9-slice 边距登记表（@2x 像素）。名称与 asset-manifest.md 对齐。 */
const SLICE_TABLE: Readonly<Record<string, SliceInsets>> = Object.freeze({
  panel_cream: { left: 40, right: 40, top: 40, bottom: 40 },
  panel_board: { left: 48, right: 48, top: 48, bottom: 48 },
  btn_primary: { left: 60, right: 60, top: 40, bottom: 40 },
  btn_normal: { left: 60, right: 60, top: 40, bottom: 40 },
  chip: { left: 36, right: 36, top: 36, bottom: 36 },
  nameplate: { left: 36, right: 36, top: 36, bottom: 36 },
  topbar: { left: 60, right: 60, top: 45, bottom: 45 },
  log_bubble: { left: 48, right: 48, top: 48, bottom: 48 },
  ribbon_win: { left: 80, right: 80, top: 55, bottom: 55 },
  ribbon_lose: { left: 80, right: 80, top: 55, bottom: 55 },
  hpbar_track: { left: 20, right: 20, top: 20, bottom: 20 },
  hpbar_fill_green: { left: 16, right: 16, top: 16, bottom: 16 },
  hpbar_fill_red: { left: 16, right: 16, top: 16, bottom: 16 },
});

/** 贴图 bundle 名，与目录约定一致；不存在时整个皮肤层安静降级。 */
export const UI_ART_BUNDLE = "ui-art";

export class UiSkin {
  private static instance: UiSkin | null = null;
  private bundle: AssetManager.Bundle | null = null;
  private ready = false;
  private readonly frames = new Map<string, SpriteFrame | null>();
  /** 标题书法字（马善政楷书子集，OFL）。undefined = 还没请求；null = 没有或加载失败。 */
  private titleFont: TTFFont | null | undefined = undefined;
  /** 水墨洗散 effect。undefined = 还没请求；null = 没有或加载失败。 */
  private inkEffect: EffectAsset | null | undefined = undefined;
  /** 水墨溅墨 effect，规则同 inkEffect。 */
  private splashEffect: EffectAsset | null | undefined = undefined;
  /** 正在飞的贴图/字体/effect 数。归零才派发 ready，避免每张图都整页重挂。 */
  private inflight = 0;

  private noteLoadStart(): void {
    this.inflight += 1;
  }

  private noteLoadEnd(): void {
    this.inflight = Math.max(0, this.inflight - 1);
    if (this.inflight === 0) {
      director.emit(UI_SKIN_READY_EVENT);
    }
  }

  static shared(): UiSkin {
    if (!UiSkin.instance) {
      UiSkin.instance = new UiSkin();
      // 首次访问即异步尝试加载贴图 bundle；不存在则安静回退。
      void UiSkin.instance.load();
    }
    return UiSkin.instance;
  }

  /** 预加载贴图 bundle。bundle 不存在则标记为"无皮肤"，全部走回退，不报错。 */
  load(): Promise<void> {
    if (this.ready) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      assetManager.loadBundle(UI_ART_BUNDLE, (err, bundle) => {
        if (err || !bundle) {
          this.bundle = null; // 无皮肤，全回退
        } else {
          this.bundle = bundle;
          // 转场的 shader 要在第一次换页前就绪，否则第一次点「新的旅途」没有效果。
          this.requestInkEffect();
          this.requestSplashEffect();
          director.emit(UI_SKIN_READY_EVENT);
        }
        this.ready = true;
        resolve();
      });
    });
  }

  hasSkin(): boolean {
    return this.bundle !== null;
  }

  /**
   * 按名取 SpriteFrame。已缓存直接返回；bundle 里没有该图返回 null（回退）。
   * 同步接口：只返回已加载缓存的帧，未命中触发一次异步预取但当次返回 null，
   * 保证调用方始终能同步决定"用贴图还是回退"。
   */
  getFrame(name: string): SpriteFrame | null {
    if (this.frames.has(name)) {
      return this.frames.get(name) ?? null;
    }
    if (!this.bundle) {
      // bundle 还在异步加载：本次回退即可，不能写 null 缓存；
      // 否则 bundle 就绪后的重刷仍会命中永久 null，标题首帧永远没有背景。
      return null;
    }
    // 异步预取：按 Texture2D 加载再包装成 SpriteFrame（与 portrait.ts 一致，
    // 因为 UI 图是 texture-type 导入，没有独立 spriteFrame 子资源）。
    // 加载完成后派发 ready 事件，让 AppShell 重刷并用上刚就绪的贴图。
    this.frames.set(name, null);
    this.noteLoadStart();
    this.bundle.load(`${name}/texture`, Texture2D, (err, texture) => {
      if (err || !texture) {
        this.frames.set(name, null);
        this.noteLoadEnd();
        return;
      }
      const sf = new SpriteFrame();
      sf.texture = texture;
      this.frames.set(name, sf);
      this.noteLoadEnd();
    });
    return null;
  }

  /** 发起一次溅墨 effect 加载。 */
  private requestSplashEffect(): void {
    if (this.splashEffect !== undefined || !this.bundle) {
      return;
    }
    this.splashEffect = null;
    this.noteLoadStart();
    this.bundle.load("effects/ink-splash", EffectAsset, (err, effect) => {
      this.splashEffect = err || !effect ? null : effect;
      this.noteLoadEnd();
    });
  }

  /** 水墨溅墨材质。没加载完返回 null，调用方只播现有的闪白。 */
  getInkSplashMaterial(): Material | null {
    if (this.splashEffect === undefined) {
      this.requestSplashEffect();
      return null;
    }
    if (!this.splashEffect) {
      return null;
    }
    const material = new Material();
    material.initialize({ effectAsset: this.splashEffect, defines: { USE_TEXTURE: true } });
    return material;
  }

  /** 发起一次 effect 加载。已发起过或没有 bundle 就什么都不做。 */
  private requestInkEffect(): void {
    if (this.inkEffect !== undefined || !this.bundle) {
      return;
    }
    this.inkEffect = null;
    this.noteLoadStart();
    this.bundle.load("effects/ink-wash", EffectAsset, (err, effect) => {
      this.inkEffect = err || !effect ? null : effect;
      this.noteLoadEnd();
    });
  }

  /**
   * 水墨洗散材质。规则同 getFrame：effect 已加载就返回一个新材质；没加载触发一次异步加载并返回 null，
   * 调用方走无转场的回退，页面照常切换。
   */
  getInkMaterial(): Material | null {
    if (this.inkEffect === undefined) {
      this.requestInkEffect();
      return null;
    }
    if (!this.inkEffect) {
      return null;
    }
    const material = new Material();
    material.initialize({ effectAsset: this.inkEffect, defines: { USE_TEXTURE: true } });
    return material;
  }

  /**
   * 标题字体。同步接口，规则同 getFrame：已加载返回字体；未加载触发一次异步加载并返回 null，
   * 加载完成后派发 ready 事件让 AppShell 重刷。调用方拿到 null 时用系统字体。
   */
  getTitleFont(): TTFFont | null {
    if (this.titleFont !== undefined) {
      return this.titleFont;
    }
    if (!this.bundle) {
      return null;
    }
    this.titleFont = null;
    this.noteLoadStart();
    this.bundle.load("fonts/title", TTFFont, (err, font) => {
      if (!err && font) {
        this.titleFont = font;
      }
      this.noteLoadEnd();
    });
    return null;
  }

  sliceOf(name: string): SliceInsets | null {
    return SLICE_TABLE[name] ?? null;
  }

  /** 把一个 Sprite 配成 9-slice（若该名有登记的边距）。 */
  applySlice(sprite: Sprite, name: string): void {
    const inset = this.sliceOf(name);
    if (!inset) {
      return;
    }
    sprite.type = Sprite.Type.SLICED;
    const sf = sprite.spriteFrame;
    if (sf) {
      sf.insetLeft = inset.left;
      sf.insetRight = inset.right;
      sf.insetTop = inset.top;
      sf.insetBottom = inset.bottom;
    }
  }
}

/**
 * 全界面统一字体：所有产品界面的 Label 都走这里，用马善政楷书子集（含全部界面用字，见 tools/title_font.py）。
 * 字体还没加载或加载失败时用系统字体，不留空白；加载完成后 AppShell 会收到 ready 事件重刷当前页。
 */
export function applyUiFont(label: Label): void {
  const font = UiSkin.shared().getTitleFont();
  if (font) {
    label.useSystemFont = false;
    label.font = font;
  } else {
    label.useSystemFont = true;
  }
}
