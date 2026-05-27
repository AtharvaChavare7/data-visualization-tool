import { useRef, forwardRef, useImperativeHandle, useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  RadarChart,
  Radar as RadarShape,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadialBarChart,
  RadialBar,
  Treemap,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { ChartConfig, DEFAULT_COLORS, TextElement } from "./chart-types";

interface Props {
  config: ChartConfig;
  onConfigChange?: (partial: Partial<ChartConfig>) => void;
  selectedTextElement?: TextElement | null;
  onSelectText?: (el: TextElement | null) => void;
}

export interface ChartPreviewHandle {
  getSVG: () => string | null;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e5e5e5",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 12,
        color: "#404040",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
      }}
    >
      <p style={{ color: "#a3a3a3", marginBottom: 4 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <span style={{ color: "#0a0a0a", fontWeight: 500 }}>{p.value}</span>
        </p>
      ))}
    </div>
  );
};

/* ─── Draggable wrapper ─── */
function Draggable({
  position,
  onDragEnd,
  onClickNoDrag,
  children,
  containerRef,
  anchor = "center",
  isSelected = false,
}: {
  position: { x: number; y: number };
  onDragEnd: (pos: { x: number; y: number }) => void;
  onClickNoDrag?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  anchor?: "center" | "left";
  isSelected?: boolean;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragState = useRef<{ startMouseX: number; startMouseY: number; startX: number; startY: number } | null>(null);
  const didDrag = useRef(false);
  const mouseDownEvent = useRef<React.MouseEvent | null>(null);
  const [localPos, setLocalPos] = useState(position);

  useEffect(() => {
    if (!dragging) {
      setLocalPos(position);
    }
  }, [position, dragging]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const container = containerRef.current;
      if (!container) return;

      didDrag.current = false;
      mouseDownEvent.current = e;
      setDragging(true);
      dragState.current = {
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: localPos.x,
        startY: localPos.y,
      };
    },
    [containerRef, localPos]
  );

  useEffect(() => {
    if (!dragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container || !dragState.current) return;

      const rect = container.getBoundingClientRect();
      const dx = (e.clientX - dragState.current.startMouseX) / rect.width;
      const dy = (e.clientY - dragState.current.startMouseY) / rect.height;

      const newX = Math.max(0, Math.min(1, dragState.current.startX + dx));
      const newY = Math.max(0, Math.min(1, dragState.current.startY + dy));

      setLocalPos({ x: newX, y: newY });
      didDrag.current = true;
    };

    const handleMouseUp = () => {
      setDragging(false);
      if (didDrag.current) {
        onDragEnd(localPos);
      } else if (onClickNoDrag && mouseDownEvent.current) {
        onClickNoDrag(mouseDownEvent.current);
      }
      dragState.current = null;
      mouseDownEvent.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging, containerRef, onDragEnd, localPos, onClickNoDrag]);

  return (
    <div
      ref={elRef}
      onMouseDown={handleMouseDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="absolute select-none"
      style={{
        left: `${localPos.x * 100}%`,
        top: `${localPos.y * 100}%`,
        transform: anchor === "left" ? "translate(0, -50%)" : "translate(-50%, -50%)",
        cursor: dragging ? "grabbing" : "grab",
        zIndex: dragging ? 50 : 10,
        outline: isSelected
          ? "2px solid #3b82f6"
          : hovered || dragging
          ? "1.5px dashed #a3a3a3"
          : "1.5px dashed transparent",
        outlineOffset: 4,
        borderRadius: 4,
        transition: dragging ? "none" : "outline-color 0.15s",
      }}
    >
      {children}
    </div>
  );
}

/* ─── On-Canvas Color Picker (rendered via portal) ─── */
const PICKER_SWATCHES = [
  "#0a0a0a", "#404040", "#737373", "#a3a3a3", "#d4d4d4",
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4",
  "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e",
  "#0d9488", "#059669", "#2563eb", "#7c3aed", "#be185d",
];

function CanvasColorPicker({
  x,
  y,
  currentColor,
  onColorChange,
  onClose,
}: {
  x: number;
  y: number;
  currentColor: string;
  onColorChange: (color: string) => void;
  onClose: () => void;
}) {
  const pickerRef = useRef<HTMLDivElement>(null);
  const [hexInput, setHexInput] = useState(currentColor);

  useEffect(() => {
    setHexInput(currentColor);
  }, [currentColor]);

  // Clamp picker so it doesn't overflow the viewport
  const [adjustedPos, setAdjustedPos] = useState({ left: x, top: y + 8 });
  useEffect(() => {
    const el = pickerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = x - rect.width / 2;
    let top = y + 8;
    if (left < 8) left = 8;
    if (left + rect.width > vw - 8) left = vw - 8 - rect.width;
    if (top + rect.height > vh - 8) top = y - rect.height - 8;
    setAdjustedPos({ left: left + rect.width / 2, top });
  }, [x, y]);

  const handleHexSubmit = () => {
    const hex = hexInput.startsWith("#") ? hexInput : `#${hexInput}`;
    if (/^#[0-9A-Fa-f]{3,8}$/.test(hex)) {
      onColorChange(hex);
    }
  };

  return createPortal(
    <div
      ref={pickerRef}
      data-color-picker
      style={{
        position: "fixed",
        left: adjustedPos.left,
        top: adjustedPos.top,
        zIndex: 9999,
        transform: "translateX(-50%)",
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div
        className="rounded-lg"
        style={{
          background: "#fff",
          border: "1px solid #e5e5e5",
          boxShadow: "0 4px 24px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)",
          padding: 10,
          width: 192,
        }}
      >
        {/* Current color indicator */}
        <div className="flex items-center gap-2 pb-2 mb-2" style={{ borderBottom: "1px solid #f0f0f0" }}>
          <div
            className="w-6 h-6 rounded shrink-0"
            style={{
              backgroundColor: currentColor,
              border: "1px solid #e5e5e5",
            }}
          />
          <div className="flex-1 flex items-center gap-1">
            <input
              type="text"
              value={hexInput}
              onChange={(e) => setHexInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleHexSubmit();
              }}
              onBlur={handleHexSubmit}
              className="w-full bg-neutral-50 rounded px-1.5 py-0.5 outline-none"
              style={{
                fontSize: 11,
                fontFamily: "monospace",
                color: "#404040",
                border: "1px solid #e5e5e5",
              }}
            />
          </div>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-neutral-100"
            style={{ fontSize: 12, color: "#a3a3a3", lineHeight: 1 }}
          >
            &times;
          </button>
        </div>

        {/* Swatches grid */}
        <div className="grid grid-cols-5 gap-1.5">
          {PICKER_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              onClick={() => {
                onColorChange(swatch);
                setHexInput(swatch);
              }}
              className="w-7 h-7 rounded-md transition-transform hover:scale-110"
              style={{
                backgroundColor: swatch,
                border: currentColor === swatch ? "2px solid #0a0a0a" : "1px solid #e5e5e5",
                outline: currentColor === swatch ? "2px solid #fff" : "none",
                outlineOffset: -3,
              }}
            />
          ))}
        </div>

        {/* Native color input for full picker */}
        <div className="mt-2 pt-2 flex items-center gap-2" style={{ borderTop: "1px solid #f0f0f0" }}>
          <label
            className="flex items-center gap-1.5 cursor-pointer w-full"
            style={{ fontSize: 11, color: "#737373" }}
          >
            <input
              type="color"
              value={currentColor}
              onChange={(e) => {
                onColorChange(e.target.value);
                setHexInput(e.target.value);
              }}
              className="w-5 h-5 rounded cursor-pointer"
              style={{ padding: 0, border: "1px solid #e5e5e5" }}
            />
            Custom color
          </label>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ─── Custom Legend ─── */
function ChartLegend({
  seriesKeys,
  colors,
  textColor,
  fontSize,
  fontWeight,
  fontFamily,
}: {
  seriesKeys: string[];
  colors: string[];
  textColor?: string;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
}) {
  return (
    <div className="flex items-center gap-4 px-2 py-1 rounded-md" style={{ fontSize: fontSize || 12 }}>
      {seriesKeys.map((key, i) => (
        <div key={key} className="flex items-center gap-1.5">
          <div
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: colors[i] || DEFAULT_COLORS[i % DEFAULT_COLORS.length] }}
          />
          <span
            className="whitespace-nowrap"
            style={{
              color: textColor || "#737373",
              fontWeight: fontWeight || 400,
              fontFamily: fontFamily ? `"${fontFamily}", system-ui, sans-serif` : undefined,
            }}
          >
            {key}
          </span>
        </div>
      ))}
    </div>
  );
}

export const ChartPreview = forwardRef<ChartPreviewHandle, Props>(({ config, onConfigChange, selectedTextElement = null, onSelectText }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Color picker for chart series colors only (text colors are edited in Typography panel)
  const [colorPicker, setColorPicker] = useState<{
    x: number;
    y: number;
    colorIndex: number;
  } | null>(null);

  // Close color picker on outside click
  useEffect(() => {
    if (!colorPicker) return;
    const handle = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-color-picker]")) return;
      setColorPicker(null);
    };
    window.addEventListener("mousedown", handle);
    return () => window.removeEventListener("mousedown", handle);
  }, [colorPicker]);

  // Open picker for chart element colors — uses viewport coords (clientX/Y)
  const openColorPicker = useCallback(
    (colorIndex: number, event: React.MouseEvent) => {
      setColorPicker({ x: event.clientX, y: event.clientY, colorIndex });
    },
    []
  );

  function color_fn(i: number) {
    return config.colors[i] || DEFAULT_COLORS[i % DEFAULT_COLORS.length];
  }

  const pickerCurrentColor = colorPicker ? color_fn(colorPicker.colorIndex) : "#000";

  const handleColorChange = useCallback(
    (newColor: string) => {
      if (!colorPicker || !onConfigChange) return;
      const newColors = [...config.colors];
      while (newColors.length <= colorPicker.colorIndex) {
        newColors.push(DEFAULT_COLORS[newColors.length % DEFAULT_COLORS.length]);
      }
      newColors[colorPicker.colorIndex] = newColor;
      onConfigChange({ colors: newColors });
    },
    [colorPicker, config.colors, onConfigChange]
  );

  const selectText = useCallback(
    (el: TextElement) => {
      onSelectText?.(el);
    },
    [onSelectText]
  );

  useImperativeHandle(ref, () => ({
    getSVG: () => {
      if (!containerRef.current) return null;
      const chartWrapper = containerRef.current.querySelector("[data-chart-area]");
      const chartSvg = chartWrapper?.querySelector("svg");
      if (!chartSvg) return null;

      const w = config.width;
      const h = config.height;

      const ns = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(ns, "svg");
      svg.setAttribute("xmlns", ns);
      svg.setAttribute("width", String(w));
      svg.setAttribute("height", String(h));
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      // Background
      const bg = document.createElementNS(ns, "rect");
      bg.setAttribute("width", String(w));
      bg.setAttribute("height", String(h));
      bg.setAttribute("fill", config.backgroundColor);
      svg.appendChild(bg);

      // Title & subtitle
      const hasTitle = !!(config.title || config.subtitle);
      if (hasTitle) {
        const tx = config.titlePosition.x * w;
        const ty = config.titlePosition.y * h;
        const titleGroup = document.createElementNS(ns, "g");
        titleGroup.setAttribute("transform", `translate(${tx}, ${ty})`);

        if (config.title) {
          const titleEl = document.createElementNS(ns, "text");
          titleEl.setAttribute("text-anchor", "start");
          titleEl.setAttribute("dominant-baseline", "middle");
          titleEl.setAttribute("fill", config.titleColor || "#0a0a0a");
          titleEl.setAttribute("font-size", String(config.titleFontSize));
          titleEl.setAttribute("font-weight", String(config.titleFontWeight));
          titleEl.setAttribute("font-family", `${config.titleFontFamily || config.fontFamily}, system-ui, sans-serif`);
          titleEl.setAttribute("letter-spacing", "-0.01em");
          titleEl.textContent = config.title;
          titleGroup.appendChild(titleEl);
        }

        if (config.subtitle) {
          const subEl = document.createElementNS(ns, "text");
          subEl.setAttribute("text-anchor", "start");
          subEl.setAttribute("dominant-baseline", "middle");
          subEl.setAttribute("fill", config.subtitleColor || "#a3a3a3");
          subEl.setAttribute("font-size", String(config.subtitleFontSize));
          subEl.setAttribute("font-weight", String(config.subtitleFontWeight));
          subEl.setAttribute("font-family", `${config.subtitleFontFamily || config.fontFamily}, system-ui, sans-serif`);
          subEl.setAttribute("y", config.title ? "18" : "0");
          subEl.textContent = config.subtitle;
          titleGroup.appendChild(subEl);
        }

        svg.appendChild(titleGroup);
      }

      // Legend
      if (config.showLegend) {
        const lx = config.legendPosition.x * w;
        const ly = config.legendPosition.y * h;
        const legendGroup = document.createElementNS(ns, "g");
        legendGroup.setAttribute("transform", `translate(${lx}, ${ly})`);

        const keys = config.seriesKeys;
        const totalItems = keys.length;
        const itemWidth = 80;
        const totalWidth = totalItems * itemWidth;
        let offsetX = -totalWidth / 2;

        keys.forEach((key, i) => {
          const c = config.colors[i] || DEFAULT_COLORS[i % DEFAULT_COLORS.length];

          const circle = document.createElementNS(ns, "circle");
          circle.setAttribute("cx", String(offsetX + 4));
          circle.setAttribute("cy", "0");
          circle.setAttribute("r", "4");
          circle.setAttribute("fill", c);
          legendGroup.appendChild(circle);

          const text = document.createElementNS(ns, "text");
          text.setAttribute("x", String(offsetX + 12));
          text.setAttribute("y", "0");
          text.setAttribute("dominant-baseline", "middle");
          text.setAttribute("fill", config.legendColor || "#737373");
          text.setAttribute("font-size", String(config.legendFontSize));
          text.setAttribute("font-weight", String(config.legendFontWeight));
          text.setAttribute("font-family", `${config.legendFontFamily || config.fontFamily}, system-ui, sans-serif`);
          text.textContent = key;
          legendGroup.appendChild(text);

          offsetX += itemWidth;
        });

        svg.appendChild(legendGroup);
      }

      // Chart SVG — now fills the full frame with padding handled via recharts margin
      const chartClone = chartSvg.cloneNode(true) as SVGElement;
      chartClone.removeAttribute("width");
      chartClone.removeAttribute("height");
      chartClone.setAttribute("width", String(w));
      chartClone.setAttribute("height", String(h));
      chartClone.setAttribute("x", "0");
      chartClone.setAttribute("y", "0");

      svg.appendChild(chartClone);

      return new XMLSerializer().serializeToString(svg);
    },
  }));

  const color = (i: number) => config.colors[i] || DEFAULT_COLORS[i % DEFAULT_COLORS.length];
  const { data, seriesKeys, showLegend, showGrid, showTooltip, showLabels, animated, borderRadius, strokeWidth } =
    config;

  const fontCSS = (family: string | undefined) =>
    `"${family || config.fontFamily || "Inter"}", system-ui, sans-serif`;
  const xAxisFontFamilyCSS = fontCSS(config.xAxisFontFamily);
  const yAxisFontFamilyCSS = fontCSS(config.yAxisFontFamily);
  const xAxisColor = config.xAxisColor || "#a3a3a3";
  const yAxisColor = config.yAxisColor || "#a3a3a3";
  const xAxisSelected = selectedTextElement === "xAxis";
  const yAxisSelected = selectedTextElement === "yAxis";
  const SELECTION_BLUE = "#3b82f6";

  // Grid config
  const gridDasharray =
    config.gridStyle === "dashed" ? "6 3" : config.gridStyle === "dotted" ? "2 3" : "0";
  const gridStroke = config.gridColor || "#e5e5e5";
  const gridOpacity = (config.gridOpacity ?? 100) / 100;
  const gridStrokeWidth = config.gridStrokeWidth ?? 1;

  // Custom YAxis tick that positions labels at the padding boundary.
  // When padding.left is 0, labels touch the left frame edge.
  const yAxisTick = ({ y, payload }: any) => (
    <text
      x={config.padding.left}
      y={y}
      dy={4}
      textAnchor="start"
      fontSize={config.yAxisFontSize ?? 11}
      fontWeight={config.yAxisFontWeight ?? 400}
      fontFamily={yAxisFontFamilyCSS}
      fill={yAxisSelected ? SELECTION_BLUE : yAxisColor}
      style={{ cursor: "pointer" }}
      onMouseDown={(e) => { e.stopPropagation(); selectText("yAxis"); }}
    >
      {payload.value}
    </text>
  );

  // Custom XAxis tick that positions labels at the bottom padding boundary.
  // When padding.bottom is 0, labels touch the bottom frame edge.
  const xAxisTick = ({ x, y, payload }: any) => (
    <text
      x={x}
      y={y}
      dy={12}
      textAnchor="middle"
      fontSize={config.xAxisFontSize ?? 11}
      fontWeight={config.xAxisFontWeight ?? 400}
      fontFamily={xAxisFontFamilyCSS}
      fill={xAxisSelected ? SELECTION_BLUE : xAxisColor}
      style={{ cursor: "pointer" }}
      onMouseDown={(e) => { e.stopPropagation(); selectText("xAxis"); }}
    >
      {payload.value}
    </text>
  );

  // Chart margin: padding controls the space from the frame edge to where
  // axis labels begin. When padding is 0, axis labels touch the frame edge.
  // The plot area (bars/lines/etc.) starts after the axis labels.
  const chartMargin = {
    top: config.padding.top,
    right: config.padding.right,
    bottom: config.padding.bottom,
    left: config.padding.left,
  };

  const xTickProps = config.xAxisTickCount > 0 ? { tickCount: config.xAxisTickCount } : {};

  const commonCartesian = [
    showGrid ? (
      <CartesianGrid
        key="cf-grid"
        strokeDasharray={gridDasharray}
        stroke={gridStroke}
        strokeOpacity={gridOpacity}
        strokeWidth={gridStrokeWidth}
        horizontal={config.gridHorizontal !== false}
        vertical={config.gridVertical === true}
      />
    ) : null,
    showTooltip ? <Tooltip key="cf-tooltip" content={<CustomTooltip />} /> : null,
  ].filter(Boolean);

  const handleTitleDragEnd = useCallback(
    (pos: { x: number; y: number }) => {
      onConfigChange?.({ titlePosition: pos });
    },
    [onConfigChange]
  );

  const handleLegendDragEnd = useCallback(
    (pos: { x: number; y: number }) => {
      onConfigChange?.({ legendPosition: pos });
    },
    [onConfigChange]
  );

  const renderChart = () => {
    switch (config.type) {
      case "bar":
        return (
          <BarChart data={data} barGap={config.barGap} barCategoryGap={`${config.barCategoryGap}%`} margin={chartMargin}>
            <XAxis key="xaxis" dataKey="name" tick={xAxisTick} axisLine={false} tickLine={false} {...xTickProps} />
            <YAxis
              key="yaxis"
              tick={yAxisTick}
              axisLine={false}
              tickLine={false}
              tickCount={config.yAxisTickCount}
            />
            {commonCartesian}
            {seriesKeys.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                fill={color(i)}
                radius={[borderRadius, borderRadius, 0, 0]}
                isAnimationActive={animated}
                barSize={config.barSize}
                onClick={(_: any, __: any, e: any) => openColorPicker(i, e)}
                cursor="pointer"
              >
                {showLabels ? <LabelList dataKey={key} position="top" fontSize={10} fill="#737373" /> : null}
              </Bar>
            ))}
          </BarChart>
        );

      case "horizontalBar":
        return (
          <BarChart data={data} layout="vertical" barGap={config.barGap} barCategoryGap={`${config.barCategoryGap}%`} margin={chartMargin}>
            <XAxis key="xaxis" type="number" tick={xAxisTick} axisLine={false} tickLine={false} tickCount={config.yAxisTickCount} />
            <YAxis
              key="yaxis"
              dataKey="name"
              type="category"
              tick={yAxisTick}
              axisLine={false}
              tickLine={false}
              {...xTickProps}
            />
            {commonCartesian}
            {seriesKeys.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                fill={color(i)}
                radius={[0, borderRadius, borderRadius, 0]}
                isAnimationActive={animated}
                barSize={config.barSize}
                onClick={(_: any, __: any, e: any) => openColorPicker(i, e)}
                cursor="pointer"
              >
                {showLabels ? <LabelList dataKey={key} position="right" fontSize={10} fill="#737373" /> : null}
              </Bar>
            ))}
          </BarChart>
        );

      case "stackedBar":
        return (
          <BarChart data={data} barCategoryGap={`${config.barCategoryGap}%`} margin={chartMargin}>
            <XAxis key="xaxis" dataKey="name" tick={xAxisTick} axisLine={false} tickLine={false} {...xTickProps} />
            <YAxis key="yaxis" tick={yAxisTick} axisLine={false} tickLine={false} tickCount={config.yAxisTickCount} />
            {commonCartesian}
            {seriesKeys.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                fill={color(i)}
                stackId="a"
                radius={i === seriesKeys.length - 1 ? [borderRadius, borderRadius, 0, 0] : [0, 0, 0, 0]}
                isAnimationActive={animated}
                barSize={config.barSize}
                onClick={(_: any, __: any, e: any) => openColorPicker(i, e)}
                cursor="pointer"
              >
                {showLabels ? <LabelList dataKey={key} position="center" fontSize={10} fill="#fff" /> : null}
              </Bar>
            ))}
          </BarChart>
        );

      case "line":
        return (
          <LineChart data={data} margin={chartMargin}>
            <XAxis key="xaxis" dataKey="name" tick={xAxisTick} axisLine={false} tickLine={false} {...xTickProps} />
            <YAxis key="yaxis" tick={yAxisTick} axisLine={false} tickLine={false} tickCount={config.yAxisTickCount} />
            {commonCartesian}
            {seriesKeys.map((key, i) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={color(i)}
                strokeWidth={strokeWidth}
                dot={{ r: 3.5, fill: "#fff", stroke: color(i), strokeWidth: 2 }}
                activeDot={{
                  r: 5,
                  fill: color(i),
                  strokeWidth: 0,
                  cursor: "pointer",
                  onClick: (_: any, e: any) => openColorPicker(i, e),
                }}
                isAnimationActive={animated}
              >
                {showLabels ? <LabelList dataKey={key} position="top" fontSize={10} fill="#737373" /> : null}
              </Line>
            ))}
          </LineChart>
        );

      case "area":
        return (
          <AreaChart data={data} margin={chartMargin}>
            <defs key="cf-defs">
              {seriesKeys.map((key, i) => (
                <linearGradient key={`grad-${key}-${i}`} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color(i)} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={color(i)} stopOpacity={0.01} />
                </linearGradient>
              ))}
            </defs>
            <XAxis key="xaxis" dataKey="name" tick={xAxisTick} axisLine={false} tickLine={false} {...xTickProps} />
            <YAxis key="yaxis" tick={yAxisTick} axisLine={false} tickLine={false} tickCount={config.yAxisTickCount} />
            {commonCartesian}
            {seriesKeys.map((key, i) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={color(i)}
                fill={`url(#grad-${i})`}
                strokeWidth={strokeWidth}
                isAnimationActive={animated}
                activeDot={{
                  r: 5,
                  fill: color(i),
                  strokeWidth: 0,
                  cursor: "pointer",
                  onClick: (_: any, e: any) => openColorPicker(i, e),
                }}
              >
                {showLabels ? <LabelList dataKey={key} position="top" fontSize={10} fill="#737373" /> : null}
              </Area>
            ))}
          </AreaChart>
        );

      case "composedLine":
        return (
          <ComposedChart data={data} barGap={config.barGap} barCategoryGap={`${config.barCategoryGap}%`} margin={chartMargin}>
            <XAxis key="xaxis" dataKey="name" tick={xAxisTick} axisLine={false} tickLine={false} {...xTickProps} />
            <YAxis key="yaxis" tick={yAxisTick} axisLine={false} tickLine={false} tickCount={config.yAxisTickCount} />
            {commonCartesian}
            {seriesKeys.map((key, i) =>
              i === 0 ? (
                <Bar
                  key={key}
                  dataKey={key}
                  fill={color(i)}
                  radius={[borderRadius, borderRadius, 0, 0]}
                  isAnimationActive={animated}
                  opacity={0.8}
                  barSize={config.barSize}
                  onClick={(_: any, __: any, e: any) => openColorPicker(i, e)}
                  cursor="pointer"
                />
              ) : (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color(i)}
                  strokeWidth={strokeWidth}
                  dot={{ r: 3.5, fill: "#fff", stroke: color(i), strokeWidth: 2 }}
                  activeDot={{
                    r: 5,
                    fill: color(i),
                    strokeWidth: 0,
                    cursor: "pointer",
                    onClick: (_: any, e: any) => openColorPicker(i, e),
                  }}
                  isAnimationActive={animated}
                />
              )
            )}
          </ComposedChart>
        );

      case "pie":
      case "donut": {
        const firstKey = seriesKeys[0] || "value";
        const innerR = config.type === "donut" ? `${config.innerRadius}%` : "0%";
        return (
          <PieChart margin={chartMargin}>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={innerR}
              outerRadius="78%"
              dataKey={firstKey}
              nameKey="name"
              isAnimationActive={animated}
              stroke="#fff"
              strokeWidth={2}
              label={
                showLabels
                  ? ({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`
                  : false
              }
              labelLine={showLabels ? { stroke: "#d4d4d4" } : false}
              onClick={(_: any, idx: number, e: any) => openColorPicker(idx, e)}
              cursor="pointer"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={color(i % config.colors.length)} />
              ))}
            </Pie>
            {showTooltip && <Tooltip content={<CustomTooltip />} />}
          </PieChart>
        );
      }

      case "scatter":
        return (
          <ScatterChart margin={chartMargin}>
            <XAxis
              key="xaxis"
              dataKey={seriesKeys[0] || "value"}
              name={seriesKeys[0] || "value"}
              tick={xAxisTick}
              axisLine={false}
              tickLine={false}
              {...xTickProps}
            />
            <YAxis
              key="yaxis"
              dataKey={seriesKeys[1] || seriesKeys[0] || "value"}
              name={seriesKeys[1] || "value2"}
              tick={yAxisTick}
              axisLine={false}
              tickLine={false}
              tickCount={config.yAxisTickCount}
            />
            {commonCartesian}
            <Scatter
              data={data}
              isAnimationActive={animated}
              onClick={(_: any, idx: number, e: any) => openColorPicker(idx, e)}
              cursor="pointer"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={color(i % config.colors.length)} />
              ))}
            </Scatter>
          </ScatterChart>
        );

      case "radar":
        return (
          <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%" margin={chartMargin}>
            <PolarGrid stroke="#e5e5e5" />
            <PolarAngleAxis dataKey="name" tick={{ fontSize: 11, fill: "#737373" }} />
            <PolarRadiusAxis tick={{ fontSize: 10, fill: "#a3a3a3" }} />
            {seriesKeys.map((key, i) => (
              <RadarShape
                key={key}
                dataKey={key}
                stroke={color(i)}
                fill={color(i)}
                fillOpacity={0.08}
                strokeWidth={strokeWidth}
                isAnimationActive={animated}
                onClick={(e: any) => openColorPicker(i, e)}
                cursor="pointer"
              />
            ))}
            {showTooltip && <Tooltip content={<CustomTooltip />} />}
          </RadarChart>
        );

      case "radialBar": {
        const firstKey = seriesKeys[0] || "value";
        const radialData = data.map((d, i) => ({ ...d, fill: color(i) }));
        return (
          <RadialBarChart data={radialData} cx="50%" cy="50%" innerRadius="20%" outerRadius="85%" barSize={16} margin={chartMargin}>
            <RadialBar
              dataKey={firstKey}
              isAnimationActive={animated}
              label={showLabels ? { position: "insideStart", fill: "#fff", fontSize: 10 } : false}
              cornerRadius={4}
              onClick={(_: any, idx: number, e: any) => openColorPicker(idx, e)}
              cursor="pointer"
            />
            {showTooltip && <Tooltip content={<CustomTooltip />} />}
          </RadialBarChart>
        );
      }

      case "treemap": {
        const firstKey = seriesKeys[0] || "value";
        const treeData = data.map((d, i) => ({
          name: d.name,
          size: typeof d[firstKey] === "number" ? d[firstKey] : 0,
          fill: color(i),
          colorIndex: i,
        }));
        return (
          <Treemap
            data={treeData}
            dataKey="size"
            nameKey="name"
            aspectRatio={4 / 3}
            stroke="#fff"
            strokeWidth={2}
            isAnimationActive={animated}
            content={({ x, y, width, height, name, fill, colorIndex }: any) => (
              <g
                cursor="pointer"
                onClick={(e: any) => {
                  if (typeof colorIndex === "number") openColorPicker(colorIndex, e);
                }}
              >
                <rect x={x} y={y} width={width} height={height} fill={fill} rx={3} />
                {width > 40 && height > 20 && (
                  <text
                    x={x + width / 2}
                    y={y + height / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#fff"
                    stroke="none"
                    fontSize={11}
                    fontFamily="Inter, sans-serif"
                    pointerEvents="none"
                  >
                    {name}
                  </text>
                )}
              </g>
            )}
          />
        );
      }

      default:
        return null;
    }
  };

  const hasTitle = !!(config.title || config.subtitle);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden"
      style={{ backgroundColor: config.backgroundColor }}
    >
      {/* Draggable Title */}
      {hasTitle && (
        <Draggable
          position={config.titlePosition}
          onDragEnd={handleTitleDragEnd}
          onClickNoDrag={(e) => {
            const el = e.target as HTMLElement;
            const rect = el.getBoundingClientRect();
            const clickY = e.clientY - rect.top;
            const midPoint = rect.height * 0.6;
            if (config.subtitle && clickY > midPoint) {
              selectText("subtitle");
            } else {
              selectText("title");
            }
          }}
          containerRef={containerRef}
          anchor="left"
        >
          <div className="text-left pointer-events-none">
            {config.title && (
              <h2
                className="whitespace-nowrap"
                style={{
                  fontSize: config.titleFontSize,
                  fontWeight: config.titleFontWeight,
                  letterSpacing: "-0.01em",
                  color: config.titleColor || "#0a0a0a",
                  fontFamily: fontCSS(config.titleFontFamily),
                  outline:
                    selectedTextElement === "title"
                      ? "1.5px solid #3b82f6"
                      : "1.5px solid transparent",
                  outlineOffset: 2,
                  borderRadius: 2,
                }}
              >
                {config.title}
              </h2>
            )}
            {config.subtitle && (
              <p
                className="mt-0.5 whitespace-nowrap"
                style={{
                  fontSize: config.subtitleFontSize,
                  fontWeight: config.subtitleFontWeight,
                  color: config.subtitleColor || "#a3a3a3",
                  fontFamily: fontCSS(config.subtitleFontFamily),
                  outline:
                    selectedTextElement === "subtitle"
                      ? "1.5px solid #3b82f6"
                      : "1.5px solid transparent",
                  outlineOffset: 2,
                  borderRadius: 2,
                }}
              >
                {config.subtitle}
              </p>
            )}
          </div>
        </Draggable>
      )}

      {/* Draggable Legend */}
      {showLegend && (
        <Draggable
          position={config.legendPosition}
          onDragEnd={handleLegendDragEnd}
          onClickNoDrag={() => selectText("legend")}
          containerRef={containerRef}
          isSelected={selectedTextElement === "legend"}
        >
          <div className="pointer-events-none">
            <ChartLegend
              seriesKeys={seriesKeys}
              colors={config.colors}
              textColor={config.legendColor}
              fontSize={config.legendFontSize}
              fontWeight={config.legendFontWeight}
              fontFamily={config.legendFontFamily || config.fontFamily}
            />
          </div>
        </Draggable>
      )}

      {/* Chart */}
      <div
        data-chart-area
        className="absolute inset-0 z-0"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
          {renderChart() || <BarChart data={[]}><Bar dataKey="value" /></BarChart>}
        </ResponsiveContainer>
      </div>

      {/* On-Canvas Color Picker — rendered via portal so it's never clipped */}
      {colorPicker && (
        <CanvasColorPicker
          x={colorPicker.x}
          y={colorPicker.y}
          currentColor={pickerCurrentColor}
          onColorChange={handleColorChange}
          onClose={() => setColorPicker(null)}
        />
      )}
    </div>
  );
});

ChartPreview.displayName = "ChartPreview";
