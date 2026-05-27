export type ChartType =
  | "bar"
  | "line"
  | "area"
  | "pie"
  | "donut"
  | "scatter"
  | "radar"
  | "radialBar"
  | "horizontalBar"
  | "stackedBar"
  | "composedLine"
  | "treemap";

export type TextElement = "title" | "subtitle" | "legend" | "xAxis" | "yAxis";

export interface DataPoint {
  id: string;
  name: string;
  [key: string]: string | number;
}

export interface ChartConfig {
  type: ChartType;
  title: string;
  subtitle: string;
  data: DataPoint[];
  seriesKeys: string[];
  colors: string[];
  showLegend: boolean;
  showGrid: boolean;
  showTooltip: boolean;
  showLabels: boolean;
  backgroundColor: string;
  borderRadius: number;
  strokeWidth: number;
  animated: boolean;
  innerRadius: number;
  barGap: number;
  barCategoryGap: number;
  barSize: number | undefined;
  width: number;
  height: number;
  titlePosition: { x: number; y: number };
  legendPosition: { x: number; y: number };
  padding: { top: number; right: number; bottom: number; left: number };
  titleColor: string;
  subtitleColor: string;
  legendColor: string;
  xAxisColor: string;
  yAxisColor: string;
  xAxisTickCount: number;
  yAxisTickCount: number;
  // Grid customization
  gridColor: string;
  gridOpacity: number;
  gridStrokeWidth: number;
  gridStyle: "solid" | "dashed" | "dotted";
  gridHorizontal: boolean;
  gridVertical: boolean;
  // Typography
  fontFamily: string;
  titleFontFamily: string;
  subtitleFontFamily: string;
  legendFontFamily: string;
  xAxisFontFamily: string;
  yAxisFontFamily: string;
  titleFontSize: number;
  titleFontWeight: number;
  subtitleFontSize: number;
  subtitleFontWeight: number;
  legendFontSize: number;
  legendFontWeight: number;
  xAxisFontSize: number;
  xAxisFontWeight: number;
  yAxisFontSize: number;
  yAxisFontWeight: number;
}

export const DEFAULT_COLORS = [
  "#6366f1",
  "#f43f5e",
  "#10b981",
  "#f59e0b",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#ef4444",
  "#06b6d4",
];

export const CHART_TYPES: { type: ChartType; label: string; icon: string }[] = [
  { type: "bar", label: "Bar", icon: "BarChart3" },
  { type: "horizontalBar", label: "H. Bar", icon: "BarChartHorizontal" },
  { type: "stackedBar", label: "Stacked", icon: "BarChart4" },
  { type: "line", label: "Line", icon: "LineChart" },
  { type: "area", label: "Area", icon: "AreaChart" },
  { type: "composedLine", label: "Composed", icon: "TrendingUp" },
  { type: "pie", label: "Pie", icon: "PieChart" },
  { type: "donut", label: "Donut", icon: "Circle" },
  { type: "scatter", label: "Scatter", icon: "ScatterChart" },
  { type: "radar", label: "Radar", icon: "Radar" },
  { type: "radialBar", label: "Radial", icon: "Target" },
  { type: "treemap", label: "Treemap", icon: "LayoutGrid" },
];

export const SAMPLE_DATA: DataPoint[] = [
  { id: "1", name: "Jan", value: 400, value2: 240 },
  { id: "2", name: "Feb", value: 300, value2: 139 },
  { id: "3", name: "Mar", value: 520, value2: 380 },
  { id: "4", name: "Apr", value: 280, value2: 390 },
  { id: "5", name: "May", value: 590, value2: 480 },
  { id: "6", name: "Jun", value: 350, value2: 280 },
];

export function getDefaultConfig(): ChartConfig {
  return {
    type: "bar",
    title: "Monthly Revenue",
    subtitle: "Jan – Jun 2026",
    data: SAMPLE_DATA,
    seriesKeys: ["value", "value2"],
    colors: [...DEFAULT_COLORS],
    showLegend: true,
    showGrid: true,
    showTooltip: true,
    showLabels: false,
    backgroundColor: "#ffffff",
    borderRadius: 6,
    strokeWidth: 2,
    animated: true,
    innerRadius: 60,
    barGap: 4,
    barCategoryGap: 20,
    barSize: undefined,
    width: 640,
    height: 420,
    titlePosition: { x: 0.08, y: 0.08 },
    legendPosition: { x: 0.5, y: 0.95 },
    padding: { top: 72, right: 28, bottom: 48, left: 28 },
    titleColor: "#0a0a0a",
    subtitleColor: "#a3a3a3",
    legendColor: "#737373",
    xAxisColor: "#a3a3a3",
    yAxisColor: "#a3a3a3",
    xAxisTickCount: 0,
    yAxisTickCount: 5,
    // Grid customization
    gridColor: "#e5e5e5",
    gridOpacity: 100,
    gridStrokeWidth: 1,
    gridStyle: "solid",
    gridHorizontal: true,
    gridVertical: false,
    // Typography
    fontFamily: "Inter",
    titleFontFamily: "Inter",
    subtitleFontFamily: "Inter",
    legendFontFamily: "Inter",
    xAxisFontFamily: "Inter",
    yAxisFontFamily: "Inter",
    titleFontSize: 18,
    titleFontWeight: 600,
    subtitleFontSize: 13,
    subtitleFontWeight: 400,
    legendFontSize: 12,
    legendFontWeight: 400,
    xAxisFontSize: 11,
    xAxisFontWeight: 400,
    yAxisFontSize: 11,
    yAxisFontWeight: 400,
  };
}