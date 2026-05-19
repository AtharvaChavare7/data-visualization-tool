import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

const ACCENT = "#0d99ff"; // Figma's selection blue
const HANDLE_SIZE = 8;
const EDGE_HIT_AREA = 12; // invisible hit area for edges

interface SelectionFrameProps {
  width: number;
  height: number;
  isSelected: boolean;
  isHovered: boolean;
  isDark: boolean;
  onResizeStart: (e: React.MouseEvent, handle: string) => void;
}

// Corner handle positions
const CORNERS = [
  { id: "nw", top: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2, cursor: "nwse-resize" },
  { id: "ne", top: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2, cursor: "nesw-resize" },
  { id: "sw", bottom: -HANDLE_SIZE / 2, left: -HANDLE_SIZE / 2, cursor: "nesw-resize" },
  { id: "se", bottom: -HANDLE_SIZE / 2, right: -HANDLE_SIZE / 2, cursor: "nwse-resize" },
] as const;

// Edge handle hit areas
const EDGES = [
  { id: "n", style: { top: -EDGE_HIT_AREA / 2, left: HANDLE_SIZE, right: HANDLE_SIZE, height: EDGE_HIT_AREA, cursor: "ns-resize" as const } },
  { id: "s", style: { bottom: -EDGE_HIT_AREA / 2, left: HANDLE_SIZE, right: HANDLE_SIZE, height: EDGE_HIT_AREA, cursor: "ns-resize" as const } },
  { id: "e", style: { right: -EDGE_HIT_AREA / 2, top: HANDLE_SIZE, bottom: HANDLE_SIZE, width: EDGE_HIT_AREA, cursor: "ew-resize" as const } },
  { id: "w", style: { left: -EDGE_HIT_AREA / 2, top: HANDLE_SIZE, bottom: HANDLE_SIZE, width: EDGE_HIT_AREA, cursor: "ew-resize" as const } },
] as const;

export function SelectionFrame({
  width,
  height,
  isSelected,
  isHovered,
  isDark,
  onResizeStart,
}: SelectionFrameProps) {
  const [activeEdge, setActiveEdge] = useState<string | null>(null);

  // Dimension label
  const showDimensions = isSelected;

  return (
    <>
      {/* Layer name label — top left, Figma-style */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            className="absolute pointer-events-none"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            style={{
              top: -22,
              left: 0,
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontFamily: "'Inter', system-ui, sans-serif",
                fontWeight: 500,
                color: ACCENT,
                whiteSpace: "nowrap",
                letterSpacing: "0.01em",
              }}
            >
              Chart Frame
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Selection border — always present when selected, faint on hover */}
      <AnimatePresence>
        {(isSelected || isHovered) && (
          <motion.div
            className="absolute inset-0 pointer-events-none rounded-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            style={{
              border: `${isSelected ? 1.5 : 1}px solid ${ACCENT}`,
              opacity: isSelected ? 1 : 0.4,
            }}
          />
        )}
      </AnimatePresence>

      {/* Corner handles */}
      <AnimatePresence>
        {isSelected && CORNERS.map((corner, i) => {
          const pos: Record<string, number> = {};
          if ("top" in corner) pos.top = corner.top;
          if ("bottom" in corner) pos.bottom = corner.bottom;
          if ("left" in corner) pos.left = corner.left;
          if ("right" in corner) pos.right = corner.right;

          return (
            <motion.div
              key={corner.id}
              className="absolute z-10"
              onMouseDown={(e) => onResizeStart(e, corner.id)}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 28,
                delay: i * 0.025,
              }}
              whileHover={{ scale: 1.3 }}
              whileTap={{ scale: 0.9 }}
              style={{
                ...pos,
                width: HANDLE_SIZE,
                height: HANDLE_SIZE,
                cursor: corner.cursor,
                backgroundColor: "#ffffff",
                border: `1.5px solid ${ACCENT}`,
                borderRadius: 2,
                boxShadow: "0 0 0 0.5px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.12)",
              }}
            />
          );
        })}
      </AnimatePresence>

      {/* Edge hit areas — invisible but show a line indicator on hover */}
      <AnimatePresence>
        {isSelected && EDGES.map((edge) => (
          <div
            key={edge.id}
            className="absolute z-10"
            onMouseDown={(e) => onResizeStart(e, edge.id)}
            onMouseEnter={() => setActiveEdge(edge.id)}
            onMouseLeave={() => setActiveEdge(null)}
            style={{
              ...edge.style,
              position: "absolute",
            }}
          >
            {/* Visual indicator line on hover */}
            <AnimatePresence>
              {activeEdge === edge.id && (
                <motion.div
                  className="absolute"
                  initial={{ opacity: 0, scaleX: edge.id === "n" || edge.id === "s" ? 0.3 : 1, scaleY: edge.id === "e" || edge.id === "w" ? 0.3 : 1 }}
                  animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  style={{
                    ...(edge.id === "n" || edge.id === "s"
                      ? { left: 0, right: 0, height: 2, top: "50%", transform: "translateY(-50%)" }
                      : { top: 0, bottom: 0, width: 2, left: "50%", transform: "translateX(-50%)" }
                    ),
                    backgroundColor: ACCENT,
                    borderRadius: 1,
                  }}
                />
              )}
            </AnimatePresence>
          </div>
        ))}
      </AnimatePresence>

      {/* Dimension label — bottom center */}
      <AnimatePresence>
        {showDimensions && (
          <motion.div
            className="absolute left-1/2 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0, y: 2, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 2, x: "-50%" }}
            transition={{ duration: 0.2, ease: "easeOut", delay: 0.05 }}
            style={{
              bottom: -28,
            }}
          >
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-md"
              style={{
                backgroundColor: ACCENT,
                fontSize: 10,
                fontFamily: "'Inter', system-ui, sans-serif",
                fontWeight: 500,
                color: "#ffffff",
                whiteSpace: "nowrap",
                letterSpacing: "0.02em",
                boxShadow: "0 2px 8px rgba(13,153,255,0.3)",
              }}
            >
              {Math.round(width)} × {Math.round(height)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}