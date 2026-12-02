/** Export publik shell "Ekor Panjang" (T5b). */
export { AppShell, type AppShellProps } from './AppShell.tsx';
export { BacktestPanel, type BacktestPanelProps } from './BacktestPanel.tsx';
export {
  DEFAULT_TAB_ID,
  TABS,
  getTabById,
  type TabDefinition,
  type TabId,
} from './tabs.ts';
export {
  equityCurvePath,
  equityCurvePoints,
  type EquityCurvePoint,
  type EquityPoint,
} from './equityChart.ts';
