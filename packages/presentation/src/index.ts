export {
  SCREEN_IDS,
  buildScreenModel,
  isScreenId,
  type ScreenAction,
  type ScreenActionInput,
  type ScreenId,
  type ScreenModel,
  type ScreenModelInput,
  type ScreenState,
} from "./screen-model.ts";
export {
  SCREEN_MANIFEST,
  isPresentationOwned,
  selectRenderer,
  withRenderer,
  type RendererKind,
  type ScreenEntry,
  type ScreenManifest,
  type SelectOptions,
} from "./manifest.ts";
export {
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  buildViewport,
  contentCenterOffset,
  type Insets,
  type Orientation,
  type Size,
  type Viewport,
  type ViewportInput,
} from "./viewport.ts";
export { NAV_BACK_PREFIX, backActionFor, backButtonLayout } from "./nav-back.ts";
export { DIAGNOSTICS_SCREEN_ID, buildDiagnosticsModel, type DiagnosticsInput } from "./diagnostics.ts";
export {
  COLOR,
  HP_COLOR,
  INK_FX,
  MOTION,
  RADIUS,
  SPACE,
  TYPE,
  inkToneForAffinity,
  toHex,
  toRgba,
  type ColorToken,
  type Rgb,
} from "./tokens.ts";
export {
  CONTRAST_BODY,
  CONTRAST_LARGE,
  MIN_HIT_SIZE,
  assertContrast,
  assertHitArea,
  contrastRatio,
  fitsScaledText,
  hitAreaOk,
  motionDurationMs,
  relativeLuminance,
  thresholdFor,
  type Box,
  type ScaledTextInput,
  type TextRole,
} from "./a11y.ts";
export { STATE_IDS, buildStateModel, type StateId, type StateModelInput } from "./states.ts";
export { estimateTextLines, splitSubcopy } from "./text-fit.ts";
export {
  buildResponsiveFrame,
  truncationFor,
  type Rect,
  type ResponsiveFrame,
  type Truncation,
  type TruncationInput,
  type TruncationStrategy,
} from "./responsive.ts";
export {
  LOBBY_ACTIONS,
  MODE_ACTION_PREFIX,
  TITLE_ACTIONS,
  buildAchievementsModel,
  buildCodexEntryModel,
  buildCodexListModel,
  buildEggsModel,
  buildGlossaryModel,
  buildModeModel,
  buildSettingsModel,
  buildSlotsModel,
  buildStatsModel,
  settingsTabName,
  buildBattleModel,
  buildOverlayModel,
  preferOverlayId,
  buildOutcomeModel,
  buildProgressModel,
  buildStarterModel,
  buildTitleModel,
  BATTLE_ACTIONS,
  OVERLAY_ACTIONS,
  OUTCOME_ACTIONS,
  PROGRESS_ACTIONS,
  STARTER_ACTIONS,
  type ArtState,
  type ModeEntryInput,
  type ModeModelInput,
  type TitleActionId,
  type BattleModelInput,
  type BattleScreenModel,
  type PlateModel,
  type OverlayKind,
  type OverlayModelInput,
  type OutcomeKind,
  type OutcomeModelInput,
  type ProgressKind,
  type ProgressModelInput,
  type StarterModelInput,
  type StarterScreenModel,
  type TitleModelInput,
} from "./screens/index.ts";
export { inside, overlaps, type LayoutBox } from "./layout/box.ts";
export {
  battleItemSlots,
  battleLayout,
  battlePanelLayout,
  battlePanelRowCapacity,
  itemTooltipBox,
  type BattleLayout,
  type BattlePanelLayout,
} from "./layout/battle-layout.ts";
export { titleLayout, type TitleLayout } from "./layout/title-layout.ts";
export { starterLayout, type StarterLayout } from "./layout/starter-layout.ts";
export { hpRatio, hpTone, type HpTone } from "./layout/hp.ts";
export {
  resolveAction,
  type ActionIntent,
  type CommandIntent,
  type RouteIntent,
} from "./dispatch.ts";
export { routeAfterCommand } from "./route-after.ts";
export {
  OVERLAY_SCREENS,
  closeOverlay,
  emptyOverlayStack,
  openOverlay,
  topOverlay,
  type CloseResult,
  type OverlayLayer,
  type OverlayScreenId,
  type OverlayStack,
} from "./overlay-stack.ts";
export {
  MATRIX_SIZE,
  ORIENTATIONS,
  auditMatrix,
  cellKey,
  expectedMatrix,
  type MatrixAudit,
  type MatrixCell,
  type MatrixGap,
  type MatrixOrientation,
} from "./audit/matrix.ts";
export {
  auditA11y,
  type A11yAuditInput,
  type AuditFinding,
  type AuditReport,
  type ContrastCase,
  type FocusCase,
  type HitAreaCase,
  type MotionCase,
  type TextScaleCase,
} from "./audit/a11y-audit.ts";
export {
  BUDGET,
  auditBudget,
  type BudgetReport,
  type BudgetSample,
  type BudgetViolation,
} from "./audit/budget.ts";
