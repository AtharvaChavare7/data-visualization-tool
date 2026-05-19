import { useState, useRef, useEffect } from "react";
import { ChartConfig, DEFAULT_COLORS } from "./chart-types";
import { getSidebarColors } from "./sidebar-theme";
import { StyleTransfer } from "./style-transfer";

interface Props {
  config: ChartConfig;
  onChange: (config: Partial<ChartConfig>) => void;
  sidebarLight?: boolean;
}

export function CustomizePanel({ config, onChange, sidebarLight = false }: Props) {
  const c = getSidebarColors(sidebarLight);
  const [paddingSeparate, setPaddingSeparate] = useState(false);

  // Drag-to-adjust state
  const dragState = useRef<{
    isDragging: boolean;
    startX: number;
    startValue: number;
    onChange: (val: number) => void;
  } | null>(null);

  const handleDragStart = (e: React.MouseEvent, currentValue: number, onValueChange: (val: number) => void) => {
    e.preventDefault();
    dragState.current = {
      isDragging: true,
      startX: e.clientX,
      startValue: currentValue,
      onChange: onValueChange,
    };
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragState.current?.isDragging) return;
      const delta = e.clientX - dragState.current.startX;
      const newValue = Math.max(0, Math.round(dragState.current.startValue + delta));
      dragState.current.onChange(newValue);
    };

    const handleMouseUp = () => {
      if (dragState.current?.isDragging) {
        dragState.current = null;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const updateColor = (idx: number, color: string) => {
    const newColors = [...config.colors];
    while (newColors.length <= idx) {
      newColors.push(DEFAULT_COLORS[newColors.length % DEFAULT_COLORS.length]);
    }
    newColors[idx] = color;
    onChange({ colors: newColors });
  };

  const isPieType = config.type === "pie" || config.type === "donut" || config.type === "radialBar";
  const isBarType = config.type === "bar" || config.type === "horizontalBar" || config.type === "stackedBar" || config.type === "composedLine";
  const hasCartesianAxes = isBarType || config.type === "line" || config.type === "area" || config.type === "scatter";

  const usesPerPointColors = isPieType || config.type === "scatter" || config.type === "treemap";
  const colorEntries = usesPerPointColors
    ? config.data.map((d, i) => ({ key: String(i), label: d.name || `Item ${i + 1}`, index: i }))
    : config.seriesKeys.map((key, i) => ({ key, label: key, index: i }));

  const inputStyle = {
    fontSize: 13,
    backgroundColor: c.inputBg,
    border: `1px solid ${c.inputBorder}`,
    color: c.inputText,
  };

  const smallInputStyle = {
    fontSize: 12,
    backgroundColor: c.inputBg,
    border: `1px solid ${c.inputBorder}`,
    color: c.inputText,
  };

  return (
    <div className="flex flex-col gap-6">
      {/* AI Style Transfer */}
      <StyleTransfer onApplyStyle={onChange} sidebarLight={sidebarLight} />

      {/* Divider */}
      <div className="h-px" style={{ backgroundColor: c.divider }} />

      {/* Title */}
      <Field label="Title" c={c}>
        <input
          value={config.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="w-full px-3 py-2 rounded-lg outline-none transition-all"
          style={inputStyle}
        />
      </Field>

      {/* Subtitle */}
      <Field label="Subtitle" c={c}>
        <input
          value={config.subtitle}
          onChange={(e) => onChange({ subtitle: e.target.value })}
          className="w-full px-3 py-2 rounded-lg outline-none transition-all"
          style={inputStyle}
        />
      </Field>

      {/* Colors */}
      <Field label="Colors" c={c}>
        <div className="flex flex-wrap gap-2.5">
          {colorEntries.map((entry) => (
            <div key={entry.key} className="flex items-center gap-2">
              <label
                className="relative w-7 h-7 rounded-full overflow-hidden cursor-pointer transition-all sb-hover-strong"
                style={{
                  backgroundColor: config.colors[entry.index] || DEFAULT_COLORS[entry.index],
                  border: `1px solid ${c.borderColor}`,
                }}
              >
                <input
                  type="color"
                  value={config.colors[entry.index] || DEFAULT_COLORS[entry.index]}
                  onChange={(e) => updateColor(entry.index, e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
              <span style={{ fontSize: 12, color: c.textMuted }}>{entry.label}</span>
            </div>
          ))}
        </div>
      </Field>

      {/* Background */}
      <Field label="Background" c={c}>
        <div className="flex items-center gap-2.5">
          <label
            className="relative w-7 h-7 rounded-full overflow-hidden cursor-pointer transition-all sb-hover-strong"
            style={{
              backgroundColor: config.backgroundColor,
              border: `1px solid ${c.borderColor}`,
            }}
          >
            <input
              type="color"
              value={config.backgroundColor}
              onChange={(e) => onChange({ backgroundColor: e.target.value })}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
          <input
            value={config.backgroundColor}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
            className="px-2.5 py-1.5 rounded-lg outline-none w-24 transition-all"
            style={smallInputStyle}
          />
        </div>
      </Field>

      {/* Dimensions */}
      <Field label="Size" c={c}>
        <div className="flex gap-2">
          <div className="flex-1">
            <span className="block mb-1" style={{ fontSize: 11, color: c.textMuted }}>Width</span>
            <input
              type="number"
              value={config.width}
              onChange={(e) => onChange({ width: parseInt(e.target.value) || 600 })}
              className="w-full px-2.5 py-1.5 rounded-lg outline-none transition-all"
              style={smallInputStyle}
            />
          </div>
          <div className="flex-1">
            <span className="block mb-1" style={{ fontSize: 11, color: c.textMuted }}>Height</span>
            <input
              type="number"
              value={config.height}
              onChange={(e) => onChange({ height: parseInt(e.target.value) || 400 })}
              className="w-full px-2.5 py-1.5 rounded-lg outline-none transition-all"
              style={smallInputStyle}
            />
          </div>
        </div>
      </Field>

      {/* Padding */}
      <Field label="Padding" c={c}>
        <div className="flex flex-col gap-2">
          <div className="relative rounded-lg p-3" style={{ backgroundColor: c.accent, border: `1px solid ${c.divider}` }}>
            {paddingSeparate ? (
              <div className="flex items-center gap-1.5">
                {/* Top */}
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="2" y="1" width="10" height="1.5" rx="0.5" fill="currentColor" />
                    <rect x="4" y="5" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.top}
                    onChange={(e) =>
                      onChange({ padding: { ...config.padding, top: Math.max(0, parseInt(e.target.value) || 0) } })
                    }
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.top, (v) =>
                        onChange({ padding: { ...config.padding, top: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                {/* Right */}
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="11.5" y="2" width="1.5" height="10" rx="0.5" fill="currentColor" />
                    <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.right}
                    onChange={(e) =>
                      onChange({ padding: { ...config.padding, right: Math.max(0, parseInt(e.target.value) || 0) } })
                    }
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.right, (v) =>
                        onChange({ padding: { ...config.padding, right: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                {/* Bottom */}
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="2" y="11.5" width="10" height="1.5" rx="0.5" fill="currentColor" />
                    <rect x="4" y="5" width="6" height="4" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.bottom}
                    onChange={(e) =>
                      onChange({ padding: { ...config.padding, bottom: Math.max(0, parseInt(e.target.value) || 0) } })
                    }
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.bottom, (v) =>
                        onChange({ padding: { ...config.padding, bottom: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                {/* Left */}
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="1" y="2" width="1.5" height="10" rx="0.5" fill="currentColor" />
                    <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.left}
                    onChange={(e) =>
                      onChange({ padding: { ...config.padding, left: Math.max(0, parseInt(e.target.value) || 0) } })
                    }
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.left, (v) =>
                        onChange({ padding: { ...config.padding, left: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                <button
                  onClick={() => setPaddingSeparate(false)}
                  className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer sb-hover sb-text-hover"
                  style={{ color: c.textMuted }}
                  title="Link horizontal & vertical padding"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.25" fill="none" />
                    <rect x="10" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.25" fill="none" />
                    <rect x="1" y="10" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.25" fill="none" />
                    <rect x="10" y="10" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.25" fill="none" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="1" y="2" width="1.5" height="10" rx="0.5" fill="currentColor" />
                    <rect x="11.5" y="2" width="1.5" height="10" rx="0.5" fill="currentColor" />
                    <rect x="4.5" y="4.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.left}
                    onChange={(e) => {
                      const v = Math.max(0, parseInt(e.target.value) || 0);
                      onChange({ padding: { ...config.padding, left: v, right: v } });
                    }}
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.left, (v) =>
                        onChange({ padding: { ...config.padding, left: v, right: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                <div className="flex-1 flex items-center gap-1.5 rounded-lg px-2.5 py-2" style={{ backgroundColor: c.inputBg, border: `1px solid ${c.inputBorder}` }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ color: c.textMuted }} className="shrink-0">
                    <rect x="2" y="1" width="10" height="1.5" rx="0.5" fill="currentColor" />
                    <rect x="2" y="11.5" width="10" height="1.5" rx="0.5" fill="currentColor" />
                    <rect x="4.5" y="4.5" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.4" />
                  </svg>
                  <input
                    type="text"
                    value={config.padding.top}
                    onChange={(e) => {
                      const v = Math.max(0, parseInt(e.target.value) || 0);
                      onChange({ padding: { ...config.padding, top: v, bottom: v } });
                    }}
                    onMouseDown={(e) =>
                      handleDragStart(e, config.padding.top, (v) =>
                        onChange({ padding: { ...config.padding, top: v, bottom: v } })
                      )
                    }
                    className="w-full bg-transparent outline-none cursor-ew-resize text-center"
                    style={{ fontSize: 12, color: c.inputText, minWidth: 0 }}
                  />
                </div>
                <button
                  onClick={() => setPaddingSeparate(true)}
                  className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-all cursor-pointer sb-hover sb-text-hover"
                  style={{ color: c.textMuted }}
                  title="Set each side separately"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="1" y="1" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.25" fill="none" />
                    <line x1="8" y1="1" x2="8" y2="15" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                    <line x1="1" y1="8" x2="15" y2="8" stroke="currentColor" strokeWidth="1" opacity="0.4" />
                  </svg>
                </button>
              </div>
            )}
          </div>
          {/* Quick presets */}
          <div className="flex gap-1.5">
            {[
              { label: "Compact", value: { top: 32, right: 16, bottom: 32, left: 16 } },
              { label: "Default", value: { top: 48, right: 24, bottom: 48, left: 24 } },
              { label: "Spacious", value: { top: 64, right: 40, bottom: 64, left: 40 } },
            ].map((preset) => {
              const isActive =
                config.padding.top === preset.value.top &&
                config.padding.right === preset.value.right &&
                config.padding.bottom === preset.value.bottom &&
                config.padding.left === preset.value.left;
              return (
                <button
                  key={preset.label}
                  onClick={() => onChange({ padding: preset.value })}
                  className="flex-1 py-1.5 rounded-md transition-colors cursor-pointer sb-hover sb-text-hover"
                  style={{
                    fontSize: 10,
                    backgroundColor: isActive ? c.activeBg : c.accent,
                    color: isActive ? c.activeText : c.textMuted,
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </Field>

      {/* Divider */}
      <div className="h-px" style={{ backgroundColor: c.divider }} />

      {/* Toggles */}
      <div className="flex flex-col gap-3.5">
        <Toggle label="Legend" checked={config.showLegend} onChange={(v) => onChange({ showLegend: v })} c={c} />
        <Toggle label="Grid lines" checked={config.showGrid} onChange={(v) => onChange({ showGrid: v })} c={c} />
        <Toggle label="Tooltip" checked={config.showTooltip} onChange={(v) => onChange({ showTooltip: v })} c={c} />
        <Toggle label="Data labels" checked={config.showLabels} onChange={(v) => onChange({ showLabels: v })} c={c} />
        <Toggle label="Animation" checked={config.animated} onChange={(v) => onChange({ animated: v })} c={c} />
      </div>

      {/* Grid Lines Customization */}
      {config.showGrid && hasCartesianAxes && (
        <>
          <div className="h-px" style={{ backgroundColor: c.divider }} />
          <Field label="Grid lines" c={c}>
            <div className="flex flex-col gap-3">
              {/* Color */}
              <div>
                <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>Color</span>
                <div className="flex items-center gap-2.5">
                  <label
                    className="relative w-7 h-7 rounded-full overflow-hidden cursor-pointer transition-all shrink-0"
                    style={{ backgroundColor: config.gridColor, border: `1px solid ${c.borderColor}` }}
                  >
                    <input
                      type="color"
                      value={config.gridColor}
                      onChange={(e) => onChange({ gridColor: e.target.value })}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                  <input
                    value={config.gridColor}
                    onChange={(e) => onChange({ gridColor: e.target.value })}
                    className="px-2.5 py-1.5 rounded-lg outline-none w-24 transition-all"
                    style={smallInputStyle}
                  />
                </div>
              </div>

              {/* Style */}
              <div>
                <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>Style</span>
                <div className="flex gap-1.5">
                  {(["solid", "dashed", "dotted"] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => onChange({ gridStyle: style })}
                      className="flex-1 flex items-center justify-center py-2 rounded-lg transition-colors cursor-pointer sb-hover"
                      style={{
                        fontSize: 11,
                        backgroundColor: config.gridStyle === style ? c.activeBg : c.accent,
                        color: config.gridStyle === style ? c.activeText : c.textMuted,
                      }}
                    >
                      <div className="flex flex-col items-center gap-1.5">
                        <svg width="32" height="2" viewBox="0 0 32 2">
                          <line
                            x1="0" y1="1" x2="32" y2="1"
                            stroke="currentColor" strokeWidth="1.5"
                            strokeDasharray={style === "dashed" ? "6 3" : style === "dotted" ? "2 3" : "0"}
                          />
                        </svg>
                        <span className="capitalize">{style}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Opacity */}
              <div>
                <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>
                  Opacity · {config.gridOpacity}%
                </span>
                <input
                  type="range" min={5} max={100}
                  value={config.gridOpacity}
                  onChange={(e) => onChange({ gridOpacity: parseInt(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
                />
              </div>

              {/* Stroke width */}
              <div>
                <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>
                  Thickness · {config.gridStrokeWidth}px
                </span>
                <input
                  type="range" min={0.5} max={4} step={0.5}
                  value={config.gridStrokeWidth}
                  onChange={(e) => onChange({ gridStrokeWidth: parseFloat(e.target.value) })}
                  className="w-full"
                  style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
                />
              </div>

              {/* Direction toggles */}
              <div className="flex flex-col gap-2">
                <MiniToggle label="Horizontal lines" checked={config.gridHorizontal} onChange={(v) => onChange({ gridHorizontal: v })} c={c} />
                <MiniToggle label="Vertical lines" checked={config.gridVertical} onChange={(v) => onChange({ gridVertical: v })} c={c} />
              </div>
            </div>
          </Field>
        </>
      )}

      {/* Divider */}
      <div className="h-px" style={{ backgroundColor: c.divider }} />

      {/* Bar radius */}
      {isBarType && (
        <Field label={`Corner radius \u00B7 ${config.borderRadius}`} c={c}>
          <input
            type="range" min={0} max={20}
            value={config.borderRadius}
            onChange={(e) => onChange({ borderRadius: parseInt(e.target.value) })}
            className="w-full"
            style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
          />
        </Field>
      )}

      {/* Bar Size */}
      {isBarType && (
        <Field label={`Bar ${config.type === "horizontalBar" ? "height" : "width"} \u00B7 ${config.barSize ?? "Auto"}`} c={c}>
          <div className="flex items-center gap-2">
            <input
              type="range" min={4} max={80}
              value={config.barSize ?? 30}
              onChange={(e) => onChange({ barSize: parseInt(e.target.value) })}
              className="flex-1"
              style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
            />
            <button
              onClick={() => onChange({ barSize: undefined })}
              className="px-2 py-1 rounded-md transition-colors cursor-pointer sb-hover sb-text-hover"
              style={{
                fontSize: 10,
                backgroundColor: config.barSize === undefined ? c.activeBg : c.accent,
                color: config.barSize === undefined ? c.activeText : c.textMuted,
              }}
            >
              Auto
            </button>
          </div>
        </Field>
      )}

      {/* Bar Gap */}
      {isBarType && config.type !== "stackedBar" && (
        <Field label={`Bar gap \u00B7 ${config.barGap}px`} c={c}>
          <input
            type="range" min={0} max={30}
            value={config.barGap}
            onChange={(e) => onChange({ barGap: parseInt(e.target.value) })}
            className="w-full"
            style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
          />
        </Field>
      )}

      {/* Category Gap */}
      {isBarType && (
        <Field label={`Category gap \u00B7 ${config.barCategoryGap}%`} c={c}>
          <input
            type="range" min={0} max={60}
            value={config.barCategoryGap}
            onChange={(e) => onChange({ barCategoryGap: parseInt(e.target.value) })}
            className="w-full"
            style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
          />
        </Field>
      )}

      {/* Stroke width */}
      {(config.type === "line" || config.type === "area" || config.type === "composedLine") && (
        <Field label={`Stroke width \u00B7 ${config.strokeWidth}`} c={c}>
          <input
            type="range" min={1} max={6}
            value={config.strokeWidth}
            onChange={(e) => onChange({ strokeWidth: parseInt(e.target.value) })}
            className="w-full"
            style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
          />
        </Field>
      )}

      {/* Inner radius for donut */}
      {isPieType && (
        <Field label={`Inner radius \u00B7 ${config.innerRadius}%`} c={c}>
          <input
            type="range" min={0} max={90}
            value={config.innerRadius}
            onChange={(e) => onChange({ innerRadius: parseInt(e.target.value) })}
            className="w-full"
            style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
          />
        </Field>
      )}

      {/* Axis Divisions */}
      {hasCartesianAxes && (
        <>
          <div className="h-px" style={{ backgroundColor: c.divider }} />
          <Field label="Axis divisions" c={c}>
            <div className="flex gap-2">
              <div className="flex-1">
                <span className="block mb-1" style={{ fontSize: 11, color: c.textMuted }}>
                  {config.type === "horizontalBar" ? "X-Axis" : "Y-Axis"} ticks
                </span>
                <input
                  type="number" min={2} max={30}
                  value={config.yAxisTickCount}
                  onChange={(e) => onChange({ yAxisTickCount: Math.max(2, parseInt(e.target.value) || 5) })}
                  className="w-full px-2.5 py-1.5 rounded-lg outline-none transition-all"
                  style={smallInputStyle}
                />
              </div>
              <div className="flex-1">
                <span className="block mb-1" style={{ fontSize: 11, color: c.textMuted }}>
                  {config.type === "horizontalBar" ? "Y-Axis" : "X-Axis"} ticks
                </span>
                <input
                  type="number" min={0} max={30}
                  value={config.xAxisTickCount}
                  onChange={(e) => onChange({ xAxisTickCount: Math.max(0, parseInt(e.target.value) || 0) })}
                  className="w-full px-2.5 py-1.5 rounded-lg outline-none transition-all"
                  style={smallInputStyle}
                />
              </div>
            </div>
            <span style={{ fontSize: 10, color: c.textSubtle }}>
              Set X-Axis to 0 for auto (show all labels)
            </span>
          </Field>
        </>
      )}
    </div>
  );
}

type SidebarColors = ReturnType<typeof getSidebarColors>;

function Field({ label, children, c }: { label: string; children: React.ReactNode; c: SidebarColors }) {
  return (
    <div className="flex flex-col gap-2.5">
      <span style={{ fontSize: 12, color: c.textMuted }}>{label}</span>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange, c }: { label: string; checked: boolean; onChange: (v: boolean) => void; c: SidebarColors }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group px-2 py-1.5 -mx-2 rounded-lg transition-colors sb-hover">
      <span className="transition-colors" style={{ fontSize: 13, color: c.inputText }}>
        {label}
      </span>
      <div
        onClick={() => onChange(!checked)}
        className="w-9 h-5 rounded-full relative transition-colors"
        style={{ backgroundColor: checked ? c.toggleOn : c.toggleOff }}
      >
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full shadow-sm transition-transform"
          style={{
            transform: checked ? "translateX(16px)" : "translateX(2px)",
            backgroundColor: checked ? c.toggleDot : c.toggleDotOff,
          }}
        />
      </div>
    </label>
  );
}

function MiniToggle({ label, checked, onChange, c }: { label: string; checked: boolean; onChange: (v: boolean) => void; c: SidebarColors }) {
  return (
    <label className="flex items-center justify-between cursor-pointer group px-2 py-1.5 -mx-2 rounded-lg transition-colors sb-hover">
      <span className="transition-colors" style={{ fontSize: 11, color: c.inputText }}>
        {label}
      </span>
      <div
        onClick={() => onChange(!checked)}
        className="w-9 h-5 rounded-full relative transition-colors"
        style={{ backgroundColor: checked ? c.toggleOn : c.toggleOff }}
      >
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full shadow-sm transition-transform"
          style={{
            transform: checked ? "translateX(16px)" : "translateX(2px)",
            backgroundColor: checked ? c.toggleDot : c.toggleDotOff,
          }}
        />
      </div>
    </label>
  );
}