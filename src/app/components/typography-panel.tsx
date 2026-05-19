import { useState, useEffect, useRef, useCallback } from "react";
import { ChartConfig } from "./chart-types";
import { getSidebarColors } from "./sidebar-theme";
import { ChevronDown, Check, Monitor, Globe, AlertCircle, Loader2 } from "lucide-react";

// Extend window type for Local Font Access API
declare global {
  interface Window {
    queryLocalFonts?: (options?: { postscriptNames?: string[] }) => Promise<FontData[]>;
  }
}
interface FontData {
  family: string;
  fullName: string;
  postscriptName: string;
  style: string;
}

interface Props {
  config: ChartConfig;
  onChange: (config: Partial<ChartConfig>) => void;
  sidebarLight?: boolean;
}

const FONT_OPTIONS = [
  { name: "Inter", category: "sans-serif" },
  { name: "Roboto", category: "sans-serif" },
  { name: "Open Sans", category: "sans-serif" },
  { name: "Lato", category: "sans-serif" },
  { name: "Montserrat", category: "sans-serif" },
  { name: "Poppins", category: "sans-serif" },
  { name: "Raleway", category: "sans-serif" },
  { name: "Nunito", category: "sans-serif" },
  { name: "Work Sans", category: "sans-serif" },
  { name: "DM Sans", category: "sans-serif" },
  { name: "Plus Jakarta Sans", category: "sans-serif" },
  { name: "Space Grotesk", category: "sans-serif" },
  { name: "Outfit", category: "sans-serif" },
  { name: "Manrope", category: "sans-serif" },
  { name: "IBM Plex Sans", category: "sans-serif" },
  { name: "Source Sans 3", category: "sans-serif" },
  { name: "Merriweather", category: "serif" },
  { name: "Playfair Display", category: "serif" },
  { name: "Lora", category: "serif" },
  { name: "PT Serif", category: "serif" },
  { name: "Libre Baskerville", category: "serif" },
  { name: "Source Serif 4", category: "serif" },
  { name: "Roboto Mono", category: "monospace" },
  { name: "JetBrains Mono", category: "monospace" },
  { name: "Fira Code", category: "monospace" },
  { name: "IBM Plex Mono", category: "monospace" },
  { name: "Space Mono", category: "monospace" },
];

const WEIGHT_OPTIONS = [
  { value: 100, label: "Thin" },
  { value: 200, label: "Extra Light" },
  { value: 300, label: "Light" },
  { value: 400, label: "Regular" },
  { value: 500, label: "Medium" },
  { value: 600, label: "Semi Bold" },
  { value: 700, label: "Bold" },
  { value: 800, label: "Extra Bold" },
  { value: 900, label: "Black" },
];

type TextElement = "title" | "subtitle" | "legend" | "xAxis" | "yAxis";

const TEXT_ELEMENTS: { id: TextElement; label: string; description: string }[] = [
  { id: "title", label: "Title", description: "Chart title" },
  { id: "subtitle", label: "Subtitle", description: "Chart subtitle" },
  { id: "legend", label: "Legend", description: "Legend labels" },
  { id: "xAxis", label: "X-Axis", description: "X-axis labels" },
  { id: "yAxis", label: "Y-Axis", description: "Y-axis labels" },
];

// Load Google Font dynamically
const loadedFonts = new Set<string>(["Inter"]);
const localFontFamilies = new Set<string>();

function loadGoogleFont(fontName: string | undefined) {
  if (!fontName || loadedFonts.has(fontName) || localFontFamilies.has(fontName)) return;
  loadedFonts.add(fontName);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/ /g, "+")}:wght@100;200;300;400;500;600;700;800;900&display=swap`;
  document.head.appendChild(link);
}

function getElementFontSize(config: ChartConfig, element: TextElement): number {
  switch (element) {
    case "title": return config.titleFontSize ?? 16;
    case "subtitle": return config.subtitleFontSize ?? 12;
    case "legend": return config.legendFontSize ?? 12;
    case "xAxis": return config.xAxisFontSize ?? 11;
    case "yAxis": return config.yAxisFontSize ?? 11;
  }
}

function getElementFontWeight(config: ChartConfig, element: TextElement): number {
  switch (element) {
    case "title": return config.titleFontWeight ?? 500;
    case "subtitle": return config.subtitleFontWeight ?? 400;
    case "legend": return config.legendFontWeight ?? 400;
    case "xAxis": return config.xAxisFontWeight ?? 400;
    case "yAxis": return config.yAxisFontWeight ?? 400;
  }
}

function setElementFontSize(element: TextElement, value: number): Partial<ChartConfig> {
  switch (element) {
    case "title": return { titleFontSize: value };
    case "subtitle": return { subtitleFontSize: value };
    case "legend": return { legendFontSize: value };
    case "xAxis": return { xAxisFontSize: value };
    case "yAxis": return { yAxisFontSize: value };
  }
}

function setElementFontWeight(element: TextElement, value: number): Partial<ChartConfig> {
  switch (element) {
    case "title": return { titleFontWeight: value };
    case "subtitle": return { subtitleFontWeight: value };
    case "legend": return { legendFontWeight: value };
    case "xAxis": return { xAxisFontWeight: value };
    case "yAxis": return { yAxisFontWeight: value };
  }
}

type FontTab = "google" | "local";

type LocalFontState = "idle" | "loading" | "loaded" | "denied" | "unsupported";

export function TypographyPanel({ config, onChange, sidebarLight = false }: Props) {
  const c = getSidebarColors(sidebarLight);
  const [selectedElement, setSelectedElement] = useState<TextElement | null>(null);
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const [weightDropdownOpen, setWeightDropdownOpen] = useState(false);
  const [fontSearch, setFontSearch] = useState("");
  const [fontTab, setFontTab] = useState<FontTab>("google");
  const [localFonts, setLocalFonts] = useState<string[]>([]);
  const [localFontState, setLocalFontState] = useState<LocalFontState>(
    typeof window !== "undefined" && window.queryLocalFonts ? "idle" : "unsupported"
  );
  const fontDropdownRef = useRef<HTMLDivElement>(null);
  const weightDropdownRef = useRef<HTMLDivElement>(null);

  // Load current font on mount
  useEffect(() => {
    loadGoogleFont(config.fontFamily);
  }, [config.fontFamily]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(e.target as Node)) {
        setFontDropdownOpen(false);
        setFontSearch("");
      }
      if (weightDropdownRef.current && !weightDropdownRef.current.contains(e.target as Node)) {
        setWeightDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleFontSelect = useCallback((fontName: string, isLocal = false) => {
    if (isLocal) {
      localFontFamilies.add(fontName);
    } else {
      loadGoogleFont(fontName);
    }
    onChange({ fontFamily: fontName });
    setFontDropdownOpen(false);
    setFontSearch("");
  }, [onChange]);

  const handleLoadLocalFonts = useCallback(async () => {
    if (!window.queryLocalFonts) return;
    setLocalFontState("loading");
    try {
      const fonts = await window.queryLocalFonts();
      // Deduplicate by family name
      const families = Array.from(new Set(fonts.map(f => f.family))).sort((a, b) =>
        a.localeCompare(b)
      );
      families.forEach(f => localFontFamilies.add(f));
      setLocalFonts(families);
      setLocalFontState("loaded");
    } catch (err: unknown) {
      if (err instanceof Error && (err.name === "NotAllowedError" || err.message?.includes("permission"))) {
        setLocalFontState("denied");
      } else {
        setLocalFontState("denied");
      }
    }
  }, []);

  const filteredFonts = fontSearch
    ? FONT_OPTIONS.filter(f => f.name.toLowerCase().includes(fontSearch.toLowerCase()))
    : FONT_OPTIONS;

  const filteredLocalFonts = fontSearch
    ? localFonts.filter(f => f.toLowerCase().includes(fontSearch.toLowerCase()))
    : localFonts;

  // Group fonts by category
  const sansSerif = filteredFonts.filter(f => f.category === "sans-serif");
  const serif = filteredFonts.filter(f => f.category === "serif");
  const mono = filteredFonts.filter(f => f.category === "monospace");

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

  const isLocalFont = localFontFamilies.has(config.fontFamily ?? "");

  return (
    <div className="flex flex-col gap-6">
      {/* Global Font Family */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span style={{ fontSize: 12, color: c.textMuted }}>Font family</span>
          {isLocalFont && (
            <span
              className="flex items-center gap-1 px-1.5 py-0.5 rounded"
              style={{ fontSize: 10, color: c.textSubtle, backgroundColor: c.accent }}
            >
              <Monitor size={9} />
              Local
            </span>
          )}
        </div>
        <div ref={fontDropdownRef} className="relative">
          <button
            onClick={() => { setFontDropdownOpen(!fontDropdownOpen); setFontSearch(""); }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all cursor-pointer sb-hover"
            style={{
              ...inputStyle,
              fontFamily: `"${config.fontFamily}", system-ui, sans-serif`,
            }}
          >
            <span className="truncate">{config.fontFamily}</span>
            <ChevronDown size={14} style={{ color: c.textMuted, flexShrink: 0 }} />
          </button>

          {fontDropdownOpen && (
            <div
              className="absolute left-0 right-0 mt-1 rounded-lg overflow-hidden z-50"
              style={{
                backgroundColor: sidebarLight ? "#ffffff" : "#2a2a2c",
                border: `1px solid ${c.inputBorder}`,
                boxShadow: sidebarLight
                  ? "0 8px 24px rgba(0,0,0,0.12)"
                  : "0 8px 24px rgba(0,0,0,0.4)",
                maxHeight: 320,
              }}
            >
              {/* Tabs */}
              <div
                className="flex"
                style={{ borderBottom: `1px solid ${c.divider}` }}
              >
                {([
                  { id: "google" as FontTab, label: "Google Fonts", icon: <Globe size={11} /> },
                  { id: "local" as FontTab, label: "Local Fonts", icon: <Monitor size={11} /> },
                ] as { id: FontTab; label: string; icon: React.ReactNode }[]).map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setFontTab(tab.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors cursor-pointer"
                    style={{
                      fontSize: 11,
                      color: fontTab === tab.id ? c.activeText : c.textSubtle,
                      backgroundColor: fontTab === tab.id ? c.activeBg : "transparent",
                      borderBottom: fontTab === tab.id
                        ? `2px solid ${sidebarLight ? "#171717" : "#ffffff"}`
                        : "2px solid transparent",
                    }}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="p-2" style={{ borderBottom: `1px solid ${c.divider}` }}>
                <input
                  type="text"
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  placeholder={fontTab === "google" ? "Search Google fonts..." : "Search local fonts..."}
                  autoFocus
                  className="w-full px-2.5 py-1.5 rounded-md outline-none"
                  style={{
                    fontSize: 12,
                    backgroundColor: c.inputBg,
                    border: `1px solid ${c.inputBorder}`,
                    color: c.inputText,
                  }}
                />
              </div>

              {/* Google Fonts Tab */}
              {fontTab === "google" && (
                <div className="overflow-y-auto" style={{ maxHeight: 230 }}>
                  {[
                    { label: "Sans Serif", fonts: sansSerif },
                    { label: "Serif", fonts: serif },
                    { label: "Monospace", fonts: mono },
                  ].map(group => group.fonts.length > 0 && (
                    <div key={group.label}>
                      <div
                        className="px-3 py-1.5 sticky top-0"
                        style={{
                          fontSize: 10,
                          color: c.textSubtle,
                          backgroundColor: sidebarLight ? "#f5f5f5" : "#232325",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        {group.label}
                      </div>
                      {group.fonts.map(font => {
                        const isSelected = config.fontFamily === font.name;
                        return (
                          <button
                            key={font.name}
                            onClick={() => handleFontSelect(font.name, false)}
                            onMouseEnter={() => loadGoogleFont(font.name)}
                            className="w-full flex items-center justify-between px-3 py-2 transition-colors cursor-pointer sb-hover"
                            style={{
                              fontSize: 13,
                              color: isSelected ? c.activeText : c.inputText,
                              backgroundColor: isSelected ? c.activeBg : "transparent",
                              fontFamily: `"${font.name}", ${font.category}`,
                            }}
                          >
                            <span>{font.name}</span>
                            {isSelected && !isLocalFont && <Check size={14} style={{ color: c.activeText }} />}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  {filteredFonts.length === 0 && (
                    <div className="px-3 py-4 text-center" style={{ fontSize: 12, color: c.textSubtle }}>
                      No fonts found
                    </div>
                  )}
                </div>
              )}

              {/* Local Fonts Tab */}
              {fontTab === "local" && (
                <div className="overflow-y-auto" style={{ maxHeight: 230 }}>
                  {localFontState === "unsupported" && (
                    <div className="p-4 flex flex-col items-center gap-2 text-center">
                      <AlertCircle size={20} style={{ color: c.textSubtle }} />
                      <span style={{ fontSize: 12, color: c.textSubtle }}>
                        Local font access is only supported in Chrome / Edge 103+
                      </span>
                    </div>
                  )}

                  {localFontState === "idle" && (
                    <div className="p-4 flex flex-col items-center gap-3 text-center">
                      <Monitor size={20} style={{ color: c.textSubtle }} />
                      <span style={{ fontSize: 12, color: c.textMuted }}>
                        Browse fonts installed on your device
                      </span>
                      <button
                        onClick={handleLoadLocalFonts}
                        className="px-4 py-2 rounded-lg cursor-pointer transition-colors sb-hover"
                        style={{
                          fontSize: 12,
                          backgroundColor: sidebarLight ? "#171717" : "#ffffff",
                          color: sidebarLight ? "#ffffff" : "#171717",
                        }}
                      >
                        Load local fonts
                      </button>
                    </div>
                  )}

                  {localFontState === "loading" && (
                    <div className="p-6 flex flex-col items-center gap-2">
                      <Loader2 size={18} className="animate-spin" style={{ color: c.textSubtle }} />
                      <span style={{ fontSize: 12, color: c.textSubtle }}>Loading fonts…</span>
                    </div>
                  )}

                  {localFontState === "denied" && (
                    <div className="p-4 flex flex-col items-center gap-2 text-center">
                      <AlertCircle size={20} style={{ color: "#ef4444" }} />
                      <span style={{ fontSize: 12, color: c.textMuted }}>
                        Permission denied. Allow font access in your browser settings and try again.
                      </span>
                      <button
                        onClick={handleLoadLocalFonts}
                        className="px-3 py-1.5 rounded-lg cursor-pointer transition-colors sb-hover"
                        style={{
                          fontSize: 11,
                          backgroundColor: c.inputBg,
                          border: `1px solid ${c.inputBorder}`,
                          color: c.inputText,
                        }}
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {localFontState === "loaded" && (
                    <>
                      {/* Font count badge */}
                      <div
                        className="px-3 py-1.5 sticky top-0 flex items-center justify-between"
                        style={{
                          fontSize: 10,
                          color: c.textSubtle,
                          backgroundColor: sidebarLight ? "#f5f5f5" : "#232325",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          borderBottom: `1px solid ${c.divider}`,
                        }}
                      >
                        <span>System Fonts</span>
                        <span style={{ color: c.textSubtle }}>
                          {filteredLocalFonts.length} of {localFonts.length}
                        </span>
                      </div>
                      {filteredLocalFonts.length === 0 ? (
                        <div className="px-3 py-4 text-center" style={{ fontSize: 12, color: c.textSubtle }}>
                          No fonts found
                        </div>
                      ) : (
                        filteredLocalFonts.map(family => {
                          const isSelected = config.fontFamily === family;
                          return (
                            <button
                              key={family}
                              onClick={() => handleFontSelect(family, true)}
                              className="w-full flex items-center justify-between px-3 py-2 transition-colors cursor-pointer sb-hover"
                              style={{
                                fontSize: 13,
                                color: isSelected ? c.activeText : c.inputText,
                                backgroundColor: isSelected ? c.activeBg : "transparent",
                                fontFamily: `"${family}", system-ui, sans-serif`,
                              }}
                            >
                              <span>{family}</span>
                              {isSelected && isLocalFont && <Check size={14} style={{ color: c.activeText }} />}
                            </button>
                          );
                        })
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px" style={{ backgroundColor: c.divider }} />

      {/* Text Elements */}
      <div className="flex flex-col gap-2.5">
        <span style={{ fontSize: 12, color: c.textMuted }}>Text elements</span>
        <div className="flex flex-col gap-1">
          {TEXT_ELEMENTS.map(el => {
            const isSelected = selectedElement === el.id;
            const fontSize = getElementFontSize(config, el.id);
            const fontWeight = getElementFontWeight(config, el.id);
            const weightLabel = WEIGHT_OPTIONS.find(w => w.value === fontWeight)?.label || String(fontWeight);

            return (
              <div key={el.id}>
                <button
                  onClick={() => setSelectedElement(isSelected ? null : el.id)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all cursor-pointer sb-hover"
                  style={{
                    backgroundColor: isSelected ? c.activeBg : "transparent",
                    color: isSelected ? c.activeText : c.inputText,
                  }}
                >
                  <div className="flex flex-col items-start gap-0.5">
                    <span style={{ fontSize: 13 }}>{el.label}</span>
                    <span style={{ fontSize: 10, color: c.textSubtle }}>
                      {fontSize}px  ·  {weightLabel}
                    </span>
                  </div>
                  <span
                    className="px-2 py-1 rounded-md"
                    style={{
                      fontSize: Math.min(fontSize, 16),
                      fontWeight: fontWeight,
                      fontFamily: `"${config.fontFamily}", system-ui, sans-serif`,
                      color: c.textMuted,
                      backgroundColor: c.accent,
                    }}
                  >
                    Aa
                  </span>
                </button>

                {/* Expanded controls */}
                {isSelected && (
                  <div
                    className="mx-1 mb-1 p-3 rounded-lg flex flex-col gap-3"
                    style={{ backgroundColor: c.accent, border: `1px solid ${c.divider}` }}
                  >
                    {/* Font Size */}
                    <div>
                      <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>
                        Size · {fontSize}px
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={8}
                          max={48}
                          value={fontSize}
                          onChange={(e) => onChange(setElementFontSize(el.id, parseInt(e.target.value)))}
                          className="flex-1"
                          style={{ accentColor: sidebarLight ? "#171717" : "#ffffff" }}
                        />
                        <input
                          type="number"
                          min={6}
                          max={72}
                          value={fontSize}
                          onChange={(e) => onChange(setElementFontSize(el.id, Math.max(6, parseInt(e.target.value) || 11)))}
                          className="w-14 px-2 py-1 rounded-md outline-none text-center"
                          style={smallInputStyle}
                        />
                      </div>
                    </div>

                    {/* Font Weight */}
                    <div ref={el.id === selectedElement ? weightDropdownRef : undefined}>
                      <span className="block mb-1.5" style={{ fontSize: 11, color: c.textMuted }}>
                        Weight
                      </span>
                      <div className="relative">
                        <button
                          onClick={() => setWeightDropdownOpen(!weightDropdownOpen)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-all cursor-pointer sb-hover"
                          style={smallInputStyle}
                        >
                          <span>
                            {weightLabel}
                            <span style={{ color: c.textSubtle, marginLeft: 6 }}>{fontWeight}</span>
                          </span>
                          <ChevronDown size={12} style={{ color: c.textMuted }} />
                        </button>

                        {weightDropdownOpen && (
                          <div
                            className="absolute left-0 right-0 mt-1 rounded-lg overflow-hidden z-50"
                            style={{
                              backgroundColor: sidebarLight ? "#ffffff" : "#2a2a2c",
                              border: `1px solid ${c.inputBorder}`,
                              boxShadow: sidebarLight
                                ? "0 4px 16px rgba(0,0,0,0.10)"
                                : "0 4px 16px rgba(0,0,0,0.35)",
                              maxHeight: 200,
                              overflowY: "auto",
                            }}
                          >
                            {WEIGHT_OPTIONS.map(w => {
                              const isActive = fontWeight === w.value;
                              return (
                                <button
                                  key={w.value}
                                  onClick={() => {
                                    onChange(setElementFontWeight(el.id, w.value));
                                    setWeightDropdownOpen(false);
                                  }}
                                  className="w-full flex items-center justify-between px-3 py-1.5 transition-colors cursor-pointer sb-hover"
                                  style={{
                                    fontSize: 12,
                                    fontWeight: w.value,
                                    fontFamily: `"${config.fontFamily}", system-ui, sans-serif`,
                                    color: isActive ? c.activeText : c.inputText,
                                    backgroundColor: isActive ? c.activeBg : "transparent",
                                  }}
                                >
                                  <span>{w.label}</span>
                                  <span style={{ color: c.textSubtle }}>{w.value}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}