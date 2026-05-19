import {
  BarChart3,
  BarChartHorizontal,
  BarChart4,
  LineChart,
  AreaChart,
  TrendingUp,
  PieChart,
  Circle,
  ScatterChart,
  Radar,
  Target,
  LayoutGrid,
} from "lucide-react";
import { ChartType, CHART_TYPES } from "./chart-types";
import { soundChartSelect } from "./sounds";

const iconMap: Record<string, React.ElementType> = {
  BarChart3,
  BarChartHorizontal,
  BarChart4,
  LineChart,
  AreaChart,
  TrendingUp,
  PieChart,
  Circle,
  ScatterChart,
  Radar,
  Target,
  LayoutGrid,
};

interface Props {
  selected: ChartType;
  onSelect: (type: ChartType) => void;
  sidebarLight?: boolean;
}

export function ChartTypeSelector({ selected, onSelect, sidebarLight = false }: Props) {
  return (
    <div className="grid grid-cols-3 gap-1">
      {CHART_TYPES.map((ct) => {
        const Icon = iconMap[ct.icon];
        const isActive = selected === ct.type;
        return (
          <button
            key={ct.type}
            onClick={() => {
              onSelect(ct.type);
              soundChartSelect();
            }}
            className="flex flex-col items-center gap-1.5 rounded-lg px-2 py-3 transition-all cursor-pointer sb-hover sb-text-hover"
            style={{
              fontSize: 11,
              backgroundColor: isActive
                ? sidebarLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.15)"
                : "transparent",
              color: isActive
                ? sidebarLight ? "#171717" : "#ffffff"
                : sidebarLight ? "#a3a3a3" : "#737373",
            }}
          >
            <Icon size={17} strokeWidth={isActive ? 2 : 1.5} />
            <span>{ct.label}</span>
          </button>
        );
      })}
    </div>
  );
}