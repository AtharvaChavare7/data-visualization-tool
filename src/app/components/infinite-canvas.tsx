import { useState, useRef, useCallback, useEffect } from "react";

interface InfiniteCanvasProps {
  children: React.ReactNode;
  isDark: boolean;
  onPanChange?: (pan: { x: number; y: number }) => void;
  onZoomChange?: (zoom: number) => void;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 3;
const ZOOM_SENSITIVITY = 0.001;

export function InfiniteCanvas({ children, isDark, onPanChange, onZoomChange }: InfiniteCanvasProps) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const panOrigin = useRef({ x: 0, y: 0 });
  const isSpaceHeld = useRef(false);

  // Notify parent of zoom/pan changes
  useEffect(() => {
    onZoomChange?.(zoom);
  }, [zoom, onZoomChange]);

  useEffect(() => {
    onPanChange?.(pan);
  }, [pan, onPanChange]);

  // Space key tracking for space+drag panning
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat) {
        isSpaceHeld.current = true;
        if (containerRef.current) {
          containerRef.current.style.cursor = "grab";
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        isSpaceHeld.current = false;
        if (containerRef.current && !isPanning.current) {
          containerRef.current.style.cursor = "";
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      // Pan with middle mouse button, or space+left click, or left click on background
      const isMiddle = e.button === 1;
      const isSpaceDrag = e.button === 0 && isSpaceHeld.current;
      const isBackgroundClick = e.button === 0 && e.target === containerRef.current;

      if (isMiddle || isSpaceDrag || isBackgroundClick) {
        e.preventDefault();
        isPanning.current = true;
        panStart.current = { x: e.clientX, y: e.clientY };
        panOrigin.current = { ...pan };
        if (containerRef.current) {
          containerRef.current.style.cursor = "grabbing";
        }
      }
    },
    [pan]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isPanning.current) return;
      const dx = e.clientX - panStart.current.x;
      const dy = e.clientY - panStart.current.y;
      setPan({
        x: panOrigin.current.x + dx,
        y: panOrigin.current.y + dy,
      });
    };

    const handleMouseUp = () => {
      if (!isPanning.current) return;
      isPanning.current = false;
      if (containerRef.current) {
        containerRef.current.style.cursor = isSpaceHeld.current ? "grab" : "";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      // Only zoom when Ctrl/Cmd is held (pinch-to-zoom or ctrl+scroll)
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;

        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const delta = -e.deltaY * ZOOM_SENSITIVITY;
        const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * (1 + delta)));
        const scale = newZoom / zoom;

        // Zoom toward cursor position
        setPan((prev) => ({
          x: mouseX - scale * (mouseX - prev.x),
          y: mouseY - scale * (mouseY - prev.y),
        }));
        setZoom(newZoom);
      } else {
        // Regular scroll = pan
        setPan((prev) => ({
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        }));
      }
    },
    [zoom]
  );

  // Prevent default for ctrl+wheel at the DOM level to avoid browser zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const zoomPercent = Math.round(zoom * 100);

  // Dot grid pattern - moves with pan, scales with zoom
  const dotColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";
  const gridSize = 24 * zoom;
  const offsetX = pan.x % gridSize;
  const offsetY = pan.y % gridSize;

  return (
    <div
      ref={containerRef}
      className="size-full overflow-hidden relative"
      onMouseDown={handleMouseDown}
      onWheel={handleWheel}
      style={{
        backgroundImage: `radial-gradient(circle, ${dotColor} ${Math.max(0.8, zoom * 0.8)}px, transparent ${Math.max(0.8, zoom * 0.8)}px)`,
        backgroundSize: `${gridSize}px ${gridSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
      }}
    >
      {/* Canvas content layer */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "0 0",
          position: "absolute",
          top: 0,
          left: 0,
        }}
      >
        {children}
      </div>

      {/* Zoom indicator - bottom right */}
      <div
        className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-lg px-2.5 py-1.5 select-none"
        style={{
          backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
          color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)",
          fontSize: 11,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="hover:opacity-70 transition-opacity cursor-pointer"
          title="Reset view"
        >
          {zoomPercent}%
        </button>
      </div>
    </div>
  );
}