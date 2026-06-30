import { useState, useRef, useCallback, useEffect } from "react";
import { ChartTypeSelector } from "./components/chart-type-selector";
import { DataEditor } from "./components/data-editor";
import { CustomizePanel } from "./components/customize-panel";
import { TypographyPanel } from "./components/typography-panel";
import { ChartPreview, ChartPreviewHandle } from "./components/chart-preview";
import { ExportBar } from "./components/export-bar";
import { ChartConfig, ChartType, TextElement, getDefaultConfig } from "./components/chart-types";
import { ThemeProvider, useTheme } from "./components/theme-context";
import { ThemeToggle } from "./components/theme-toggle";
import { InfiniteCanvas } from "./components/infinite-canvas";
import { SelectionFrame } from "./components/selection-frame";
import { Toaster } from "./components/ui/sonner";
import { LoadingScreen } from "./components/loading-screen";
import {
  soundTabSwitch,
  soundSidebarOpen,
  soundSidebarClose,
  soundFrameSelect,
  soundFrameDeselect,
  soundResizeStart,
} from "./components/sounds";
import {
  BarChart3,
  Database,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  Type,
} from "lucide-react";
import tallyLogo from "figma:asset/75cf81ff7e1e1dd9b2c59dd3f545711a395132d1.png";
import { Analytics } from "@vercel/analytics/react";

type SidebarTab = "type" | "data" | "style" | "typography";

const DEFAULT_WIDTH = 320;
const MIN_WIDTH = 260;
const MAX_WIDTH = 480;
const SIDEBAR_MARGIN = 12;

function AppInner() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  // Sidebar is opposite: light sidebar when dark mode, dark sidebar when light mode
  const sidebarLight = isDark; // sidebar is light-colored when app is dark

  const [config, setConfig] = useState<ChartConfig>(getDefaultConfig());
  const [activeTab, setActiveTab] = useState<SidebarTab>("type");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_WIDTH);
  const chartRef = useRef<ChartPreviewHandle>(null);
  const [chartSelected, setChartSelected] = useState(false);
  const [chartHovered, setChartHovered] = useState(false);
  const [selectedTextElement, setSelectedTextElement] = useState<TextElement | null>(null);

  // Deselect on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setChartSelected(false);
        setSelectedTextElement(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Sidebar resize state
  const isResizing = useRef(false);
  const resizeStartX = useRef(0);
  const resizeStartWidth = useRef(0);

  // Canvas offset to center the chart card initially
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [chartOffset, setChartOffset] = useState<{ x: number; y: number } | null>(null);

  // Chart dragging state
  const isDraggingChart = useRef(false);
  const chartDragStart = useRef({ x: 0, y: 0 });
  const chartDragOrigin = useRef({ x: 0, y: 0 });
  
  // Canvas zoom state
  const [canvasZoom, setCanvasZoom] = useState(1);

  // Chart resizing state
  const isResizingChart = useRef(false);
  const resizeHandle = useRef<string | null>(null);
  const resizeStartPos = useRef({ x: 0, y: 0 });
  const resizeStartDimensions = useRef({ width: 0, height: 0 });
  const resizeStartOffset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = canvasContainerRef.current;
    if (!el || chartOffset) return;
    const rect = el.getBoundingClientRect();
    setChartOffset({
      x: (rect.width / 2) - (config.width / 2),
      y: (rect.height / 2) - (config.height / 2),
    });
  }, [config.width, config.height, chartOffset]);

  const updateConfig = useCallback((partial: Partial<ChartConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleTypeChange = useCallback(
    (type: ChartType) => {
      updateConfig({ type });
    },
    [updateConfig]
  );

  const getSVG = useCallback(() => {
    return chartRef.current?.getSVG() || null;
  }, []);

  // Chart drag handlers
  const handleChartMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return; // Only left click
      e.stopPropagation(); // Prevent canvas panning
      setChartSelected(true);
      setSelectedTextElement(null);
      isDraggingChart.current = true;
      chartDragStart.current = { x: e.clientX, y: e.clientY };
      chartDragOrigin.current = { ...(chartOffset || { x: 0, y: 0 }) };
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
      soundFrameSelect();
    },
    [chartOffset]
  );

  // Chart resize handlers
  const handleResizeMouseDown = useCallback(
    (e: React.MouseEvent, handle: string) => {
      e.stopPropagation(); // Prevent chart dragging and canvas panning
      isResizingChart.current = true;
      resizeHandle.current = handle;
      resizeStartPos.current = { x: e.clientX, y: e.clientY };
      resizeStartDimensions.current = { width: config.width, height: config.height };
      resizeStartOffset.current = { ...(chartOffset || { x: 0, y: 0 }) };
      document.body.style.userSelect = "none";
      soundResizeStart();
    },
    [config.width, config.height, chartOffset]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingChart.current) {
        const dx = (e.clientX - chartDragStart.current.x) / canvasZoom;
        const dy = (e.clientY - chartDragStart.current.y) / canvasZoom;
        setChartOffset({
          x: chartDragOrigin.current.x + dx,
          y: chartDragOrigin.current.y + dy,
        });
      } else if (isResizingChart.current && resizeHandle.current) {
        const dx = (e.clientX - resizeStartPos.current.x) / canvasZoom;
        const dy = (e.clientY - resizeStartPos.current.y) / canvasZoom;
        const handle = resizeHandle.current;

        let newWidth = resizeStartDimensions.current.width;
        let newHeight = resizeStartDimensions.current.height;
        let newOffsetX = resizeStartOffset.current.x;
        let newOffsetY = resizeStartOffset.current.y;

        // Handle horizontal resizing
        if (handle.includes("e")) {
          newWidth = Math.max(200, resizeStartDimensions.current.width + dx);
        } else if (handle.includes("w")) {
          const delta = Math.min(dx, resizeStartDimensions.current.width - 200);
          newWidth = resizeStartDimensions.current.width - delta;
          newOffsetX = resizeStartOffset.current.x + delta;
        }

        // Handle vertical resizing
        if (handle.includes("s")) {
          newHeight = Math.max(200, resizeStartDimensions.current.height + dy);
        } else if (handle.includes("n")) {
          const delta = Math.min(dy, resizeStartDimensions.current.height - 200);
          newHeight = resizeStartDimensions.current.height - delta;
          newOffsetY = resizeStartOffset.current.y + delta;
        }

        updateConfig({ width: newWidth, height: newHeight });
        setChartOffset({ x: newOffsetX, y: newOffsetY });
      }
    };

    const handleMouseUp = () => {
      if (isDraggingChart.current) {
        isDraggingChart.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      } else if (isResizingChart.current) {
        isResizingChart.current = false;
        resizeHandle.current = null;
        document.body.style.userSelect = "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [canvasZoom, updateConfig]);

  // Resize handlers
  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      isResizing.current = true;
      resizeStartX.current = e.clientX;
      resizeStartWidth.current = sidebarWidth;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      e.preventDefault();
    },
    [sidebarWidth]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const delta = e.clientX - resizeStartX.current;
      const newWidth = Math.max(MIN_WIDTH, Math.min(resizeStartWidth.current + delta, MAX_WIDTH));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (!isResizing.current) return;
      isResizing.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const tabs: { id: SidebarTab; label: string; icon: React.ElementType }[] = [
    { id: "type", label: "Charts", icon: BarChart3 },
    { id: "data", label: "Data", icon: Database },
    { id: "style", label: "Style", icon: Paintbrush },
    { id: "typography", label: "Type", icon: Type },
  ];

  return (
    <div
      className="size-full relative overflow-hidden transition-colors duration-[0ms]"
      style={{ backgroundColor: isDark ? "#171717" : "#f5f5f5" }}
    >
      {/* Toast notifications */}
      <Toaster />

      {/* Floating Sidebar (opposite theme) */}
      <aside
        className="absolute top-3 z-30 flex flex-col rounded-2xl overflow-visible"
        style={{
          left: SIDEBAR_MARGIN,
          width: sidebarOpen ? sidebarWidth : "auto",
          bottom: sidebarOpen ? SIDEBAR_MARGIN : "auto",
        }}
      >
        {/* Main panel container */}
        <div
          className={`flex flex-col rounded-2xl overflow-hidden h-full relative ${sidebarLight ? "sidebar-light" : "sidebar-dark"}`}
          style={{
            backgroundColor: sidebarLight ? "#ffffff" : "#1c1c1e",
            boxShadow: sidebarLight
              ? "0 8px 40px rgba(0,0,0,0.08), 0 2px 12px rgba(0,0,0,0.04)"
              : "0 8px 40px rgba(0,0,0,0.25), 0 2px 12px rgba(0,0,0,0.15)",
          }}
        >
          {/* Logo + Toggle header */}
          <div
            className="flex items-center justify-between px-4 shrink-0"
            style={{
              paddingTop: sidebarOpen ? 16 : 12,
              paddingBottom: sidebarOpen ? 8 : 12,
            }}
          >
            <img
              src={tallyLogo}
              alt="Tally"
              className="h-7 object-contain pointer-events-none"
              style={{
                filter: sidebarLight ? "none" : "brightness(0) invert(1)",
              }}
            />
            <button
              onClick={() => {
                const opening = !sidebarOpen;
                setSidebarOpen(opening);
                opening ? soundSidebarOpen() : soundSidebarClose();
              }}
              className="p-1.5 rounded-lg transition-colors cursor-pointer ml-4 sb-hover"
              style={{
                backgroundColor: sidebarLight ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.06)",
                color: sidebarLight ? "#a3a3a3" : "#737373",
              }}
            >
              {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
          </div>

          {/* Expanded Content */}
          {sidebarOpen && (
            <>
              {/* Divider */}
              <div
                className="h-px mx-3"
                style={{
                  backgroundColor: sidebarLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
                }}
              />

              {/* Tabs */}
              <div className="flex shrink-0 px-2 pt-2">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  const showHint = tab.id === "typography" && selectedTextElement !== null && !isActive;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        soundTabSwitch();
                      }}
                      className="relative flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg transition-all cursor-pointer sb-hover"
                      style={{
                        fontSize: 12,
                        backgroundColor: isActive
                          ? sidebarLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.10)"
                          : "transparent",
                        color: isActive
                          ? sidebarLight ? "#171717" : "#ffffff"
                          : sidebarLight ? "#a3a3a3" : "#737373",
                      }}
                    >
                      <Icon size={14} strokeWidth={isActive ? 2 : 1.5} />
                      {tab.label}
                      {showHint && (
                        <span
                          className="absolute"
                          style={{
                            top: 6,
                            right: 8,
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            backgroundColor: "#3b82f6",
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Divider */}
              <div
                className="h-px mx-3 mt-2"
                style={{
                  backgroundColor: sidebarLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)",
                }}
              />

              {/* Tab Content */}
              <div
                className={`flex-1 overflow-y-auto px-4 py-4 ${sidebarLight ? "light-sidebar-scroll" : "dark-sidebar-scroll"}`}
              >
                {activeTab === "type" && (
                  <div className="flex flex-col gap-4">
                    <ChartTypeSelector
                      selected={config.type}
                      onSelect={handleTypeChange}
                      sidebarLight={sidebarLight}
                    />
                  </div>
                )}
                {activeTab === "data" && (
                  <DataEditor
                    data={config.data}
                    seriesKeys={config.seriesKeys}
                    onChange={(data) => updateConfig({ data })}
                    onSeriesKeysChange={(seriesKeys) => updateConfig({ seriesKeys })}
                    sidebarLight={sidebarLight}
                  />
                )}
                {activeTab === "style" && (
                  <CustomizePanel config={config} onChange={updateConfig} sidebarLight={sidebarLight} />
                )}
                {activeTab === "typography" && (
                  <TypographyPanel
                    config={config}
                    onChange={updateConfig}
                    sidebarLight={sidebarLight}
                    selectedTextElement={selectedTextElement}
                    onClearSelection={() => setSelectedTextElement(null)}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {/* Resize handle — right edge */}
        {sidebarOpen && (
          <div
            onMouseDown={handleResizeStart}
            className="absolute top-0 bottom-0 z-40"
            style={{
              right: -4,
              width: 8,
              cursor: "col-resize",
            }}
          >
            <div
              className="absolute top-1/2 -translate-y-1/2 rounded-full opacity-0 hover:opacity-100 transition-opacity"
              style={{
                left: 3,
                width: 3,
                height: 40,
                backgroundColor: sidebarLight ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.3)",
              }}
            />
          </div>
        )}
      </aside>

      {/* Floating top-right controls */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
        <ThemeToggle />
        <ExportBar getSVG={getSVG} isDark={isDark} />
      </div>

      {/* Chart Canvas */}
      <main
        ref={canvasContainerRef}
        className="size-full"
        style={{ backgroundColor: "transparent" }}
        onMouseDown={(e) => {
          // Deselect when clicking on canvas (not on chart or sidebar)
          const target = e.target as HTMLElement;
          if (!target.closest("[data-chart-frame]") && !target.closest("aside")) {
            if (chartSelected) soundFrameDeselect();
            setChartSelected(false);
            setSelectedTextElement(null);
          }
        }}
      >
        <InfiniteCanvas isDark={isDark} onZoomChange={setCanvasZoom}>
          {chartOffset && (
            <div
              data-chart-frame
              className="rounded-xl overflow-visible"
              style={{
                width: config.width,
                height: config.height,
                position: "absolute",
                left: chartOffset.x,
                top: chartOffset.y,
              }}
              onMouseEnter={() => setChartHovered(true)}
              onMouseLeave={() => setChartHovered(false)}
            >
              {/* Chart content */}
              <div
                onMouseDown={handleChartMouseDown}
                className="size-full rounded-xl overflow-hidden cursor-grab active:cursor-grabbing"
                style={{
                  backgroundColor: config.backgroundColor,
                  border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)",
                }}
              >
                <ChartPreview
                  ref={chartRef}
                  config={config}
                  onConfigChange={updateConfig}
                  selectedTextElement={selectedTextElement}
                  onSelectText={setSelectedTextElement}
                />
              </div>

              {/* Figma-style Selection Frame */}
              <SelectionFrame
                width={config.width}
                height={config.height}
                isSelected={chartSelected}
                isHovered={chartHovered && !chartSelected}
                isDark={isDark}
                onResizeStart={handleResizeMouseDown}
              />
            </div>
          )}
        </InfiniteCanvas>
      </main>
    </div>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(false);

  if (!loaded) {
    return <LoadingScreen onComplete={() => setLoaded(true)} />;
  }

  return (
    <ThemeProvider>
      <AppInner />
      <Analytics />
    </ThemeProvider>
  );
}