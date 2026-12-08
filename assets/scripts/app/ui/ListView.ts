import { Color, Graphics, Node, UITransform } from "cc";
import {
  COLOR,
  SPACE,
  TYPE,
  buildResponsiveFrame,
  estimateTextLines,
  splitSubcopy,
  type ResponsiveFrame,
  type ScreenAction,
  type ScreenModel,
  type ScreenState,
  type Viewport,
} from "../../vendor/jinglingPresentation";
import { makeButton } from "./Button.ts";
import { makePanel } from "./Panel.ts";
import { addLabel } from "./Text.ts";

/** 列表底板底色不透明度：比普通面板更透，让不透明的行按钮浮出来。 */
const LIST_PANEL_ALPHA = 140;

/** 五态的中文标记。只描述状态本身，不含任何单页业务文案。 */
const STATE_WORD: Readonly<Record<Exclude<ScreenState, "normal">, string>> = {
  empty: "空",
  loading: "载入中",
  error: "出错",
  locked: "未解锁",
};

export interface ListShellOptions {
  readonly viewport: Viewport;
  readonly textScale?: number;
  readonly onAction?: (actionId: string) => void;
  /** 每屏最多渲染多少个条目；超出部分由模型自己的分页行说明。 */
  readonly maxRows?: number;
  /** 把主行动当作列表第一行显示（普通样式），而不是列表下方的朱砂大按钮。用于主行动本身就是列表项的页面。 */
  readonly primaryInList?: boolean;
  /** 刚发生的一次点按反馈（已选中 / 已变更 / 已保存）。壳层给，列表只负责显示。 */
  readonly feedback?: string;
  /**
   * 行点下后先播一次回声（投镇物等）。返回 true 表示回声自己会在播完后调 onAction，
   * 列表这次不再直接下发；返回 false 或未给钩子时照旧立即下发。
   */
  readonly beforeAction?: (hit: ListActionHit) => boolean;
}

export interface ListActionHit {
  readonly actionId: string;
  /** 播回声用的宿主：和行按钮同一个父节点，坐标也按这个父节点算。 */
  readonly parent: Node;
  readonly x: number;
  readonly y: number;
}

function color(token: readonly [number, number, number], alpha = 255): Color {
  return new Color(token[0], token[1], token[2], alpha);
}

/**
 * 共享列表/详情壳。只认 ScreenModel：标题、原因、文本行、主行动与条目动作。
 * 不含任何单页业务判断，也不知道页面语义。竖屏单栏、横屏双栏。
 *
 * 五态从这里看得见，而不是只换一行小字：empty / loading / error / locked 都在列表上方
 * 挂一张 token 画的提示卡（状态词 + 原因或下一步），行照常保留（禁用行各自带原因）。
 */
export class ListView {
  private root: Node | null = null;

  mount(parent: Node, model: ScreenModel, opts: ListShellOptions): Node {
    this.unmount();
    const scale = opts.textScale ?? 1;
    const frame: ResponsiveFrame = buildResponsiveFrame(opts.viewport);
    const maxRows = opts.maxRows ?? 8;
    const inList = opts.primaryInList === true && model.primaryAction !== null;
    const listActions: ScreenAction[] = inList
      ? [model.primaryAction as ScreenAction, ...model.secondaryActions]
      : [...model.secondaryActions];
    const bottomPrimary = inList ? null : model.primaryAction;

    const root = new Node("list-view");
    root.layer = parent.layer;
    parent.addChild(root);
    // 根节点带内容尺寸：收契回声这类"从这一页飞出去"的效果要按页面坐标算落点。
    root.addComponent(UITransform).setContentSize(frame.content.width, frame.content.height);
    this.root = root;

    const capLine = (count: number) => count * TYPE.caption * scale * TYPE.lineHeightRatio;
    // 五态提示卡：状态词一行 + 最多两行说明。
    const noticeCard = model.state === "normal" ? null : model.state;
    const noticeLines = noticeCard ? this.noticeDetail(model) : [];
    const noticeH = noticeCard
      ? TYPE.body * scale * TYPE.lineHeightRatio + SPACE.sm + capLine(noticeLines.length) + SPACE.lg
      : 0;
    const feedbackH = opts.feedback ? TYPE.caption * scale * TYPE.lineHeightRatio + SPACE.xs : 0;

    // 副文案拆两行，各按估算行数留高。
    const subcopy = model.state === "normal" ? splitSubcopy(model.lines) : [];
    const subcopyH =
      subcopy.reduce((sum, text) => sum + capLine(estimateTextLines(text, frame.content.width - SPACE.xl, TYPE.caption * scale)), 0) +
      (subcopy.length > 0 ? SPACE.xs : 0);

    // 预估内容总高，让整块内容在纵向居中偏上，避免全部贴顶、底部大片空白。
    const titleBlock = TYPE.title * scale * TYPE.lineHeightRatio + SPACE.sm;
    const reasonBlock =
      model.reason && model.state === "normal" ? TYPE.body * scale * TYPE.lineHeightRatio + SPACE.sm : 0;
    const btnH = SPACE.xl + SPACE.md;
    // 五态卡占的位置由行按钮让出来，否则空态 + 一页灰行会把主行动挤出屏幕。
    const noticeRows = noticeCard ? Math.ceil(noticeH / (btnH + SPACE.sm)) : 0;
    const rowBudget = Math.max(2, maxRows - noticeRows * frame.columns);
    const rowsCount = Math.min(listActions.length, rowBudget);
    const colsForEst = frame.columns;
    const listRowsEst = Math.ceil(rowsCount / colsForEst);
    const panelBlockEst = Math.max(btnH + SPACE.lg, listRowsEst * (btnH + SPACE.sm) + SPACE.lg);
    const primaryBlock = bottomPrimary ? SPACE.lg + btnH : 0;
    const contentTotal =
      titleBlock + feedbackH + reasonBlock + subcopyH + noticeH + panelBlockEst + primaryBlock;
    // 居中偏上：内容块中心落在屏幕中心略上方（+content.height*0.06）。
    const startTop = Math.min(
      frame.content.height / 2 - SPACE.xl,
      contentTotal / 2 + frame.content.height * 0.06,
    );

    const headerY = startTop;
    addLabel(root, {
      text: model.accessibleName,
      x: 0,
      y: headerY,
      width: frame.content.width - SPACE.xl,
      fontSize: TYPE.title * scale,
      tone: "ink",
      heading: true,
    });

    let cursor = headerY - TYPE.title * scale * TYPE.lineHeightRatio - SPACE.sm;
    if (opts.feedback) {
      // 点完不静默：一句短反馈（已选中 / 已变更 / 已保存）贴着标题。
      addLabel(root, {
        text: opts.feedback,
        x: 0,
        y: cursor - TYPE.caption * scale * TYPE.lineHeightRatio / 2,
        width: frame.content.width - SPACE.xl,
        fontSize: TYPE.caption * scale,
        tone: "accent",
      });
      cursor -= TYPE.caption * scale * TYPE.lineHeightRatio + SPACE.xs;
    }
    if (model.reason && model.state === "normal") {
      addLabel(root, {
        text: model.reason,
        x: 0,
        y: cursor,
        width: frame.content.width - SPACE.xl,
        fontSize: TYPE.body * scale,
        tone: "ink",
        wrap: true,
      });
      cursor -= TYPE.body * scale * TYPE.lineHeightRatio + SPACE.sm;
    }
    if (noticeCard) {
      const cardWidth = Math.min(frame.content.width - SPACE.lg, frame.content.width);
      const card = makePanel(root, {
        name: `state-${noticeCard}`,
        x: 0,
        y: cursor - noticeH / 2,
        width: cardWidth,
        height: noticeH,
        alpha: LIST_PANEL_ALPHA,
      });
      // 状态词：出错用朱砂，其余用墨色；配一枚小方印，和正文区分开。
      const wordY = noticeH / 2 - SPACE.md - TYPE.body * scale * TYPE.lineHeightRatio / 2;
      const word = STATE_WORD[noticeCard];
      const stamp = new Node("state-stamp");
      stamp.layer = card.layer;
      card.addChild(stamp);
      const stampSize = SPACE.md;
      const ink = noticeCard === "error" ? COLOR.accent : COLOR.ink;
      const block = stamp.addComponent(Graphics);
      block.rect(-stampSize / 2, -stampSize / 2, stampSize, stampSize);
      block.fillColor = color(ink, noticeCard === "error" ? 235 : 200);
      block.fill();
      stamp.setPosition(
        -cardWidth / 2 + SPACE.lg + stampSize / 2,
        wordY,
        0,
      );
      addLabel(card, {
        text: word,
        x: 0,
        y: wordY,
        width: cardWidth - SPACE.lg * 2,
        fontSize: TYPE.body * scale,
        tone: noticeCard === "error" ? "accent" : "ink",
        heading: true,
      });
      if (noticeLines.length > 0) {
        const detail = noticeLines.join("\n");
        addLabel(card, {
          text: detail,
          x: 0,
          y: wordY - TYPE.body * scale * TYPE.lineHeightRatio / 2 - SPACE.sm - capLine(noticeLines.length) / 2,
          width: cardWidth - SPACE.lg * 2,
          fontSize: TYPE.caption * scale,
          tone: "muted",
          wrap: true,
        });
      }
      cursor -= noticeH + SPACE.sm;
    }
    for (const text of subcopy) {
      const linesHere = estimateTextLines(text, frame.content.width - SPACE.xl, TYPE.caption * scale);
      const height = capLine(linesHere);
      addLabel(root, {
        text,
        x: 0,
        y: cursor - height / 2,
        width: frame.content.width - SPACE.xl,
        fontSize: TYPE.caption * scale,
        tone: "muted",
        wrap: linesHere > 1,
      });
      cursor -= height;
    }
    if (subcopy.length > 0) {
      cursor -= SPACE.xs;
    }

    const rows: ScreenAction[] = listActions.slice(0, rowBudget);
    const cols = frame.columns;
    const buttonHeight = SPACE.xl * 2;
    const listRows = Math.ceil(rows.length / cols);
    const panelWidth = Math.min(frame.content.width - SPACE.lg, frame.content.width);
    const panelHeight = Math.max(buttonHeight + SPACE.lg, listRows * (buttonHeight + SPACE.sm) + SPACE.lg);
    const panelY = cursor - panelHeight / 2 - SPACE.sm;
    const panel = makePanel(root, {
      name: "list",
      x: 0,
      y: panelY,
      width: panelWidth,
      height: panelHeight,
      alpha: LIST_PANEL_ALPHA,
    });

    const buttonWidth = (panelWidth - SPACE.lg * (cols + 1)) / cols;
    rows.forEach((action, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = (col - (cols - 1) / 2) * (buttonWidth + SPACE.lg);
      const y = panelHeight / 2 - SPACE.lg - buttonHeight / 2 - row * (buttonHeight + SPACE.sm);
      const tap =
        action.enabled && opts.onAction
          ? () => {
              if (opts.beforeAction?.({ actionId: action.id, parent: panel, x, y })) {
                return;
              }
              opts.onAction?.(action.id);
            }
          : undefined;
      makeButton(
        panel,
        {
          action,
          x,
          y,
          width: buttonWidth,
          height: buttonHeight,
          textScale: scale,
          showReason: false,
        },
        tap,
      );
    });

    if (bottomPrimary) {
      // 主行动紧跟列表面板下方，而不是钉在屏幕最底，避免中间大片空白，
      // 也让"主行动"在视觉动线上紧接内容、层级清晰。
      const primaryY = panelY - panelHeight / 2 - SPACE.lg - buttonHeight / 2;
      const primaryX = 0;
      makeButton(
        root,
        {
          action: bottomPrimary,
          x: primaryX,
          y: primaryY,
          width: Math.min(panelWidth * 0.72, frame.content.width - SPACE.xl),
          height: buttonHeight,
          primary: true,
          textScale: scale,
        },
        bottomPrimary.enabled && opts.onAction
          ? () => {
              if (opts.beforeAction?.({ actionId: bottomPrimary.id, parent: root, x: primaryX, y: primaryY })) {
                return;
              }
              opts.onAction?.(bottomPrimary.id);
            }
          : undefined,
      );
    }

    return root;
  }

  /** 五态卡里的说明：locked / error 的原因在前，empty / loading 用模型给的下一步。 */
  private noticeDetail(model: ScreenModel): string[] {
    const parts: string[] = [];
    if (model.reason) {
      parts.push(model.reason);
    }
    for (const line of model.lines) {
      if (line.length > 0) {
        parts.push(line);
      }
    }
    return parts.slice(0, 2);
  }

  unmount(): void {
    if (!this.root) {
      return;
    }
    this.root.removeFromParent();
    this.root.destroy();
    this.root = null;
  }

  isMounted(): boolean {
    return this.root !== null;
  }
}
