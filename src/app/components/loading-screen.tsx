import { useState, useEffect } from "react";

// Soft spring-like ease-out with gentle overshoot and settle
function springEase(t: number): number {
  if (t === 0 || t === 1) return t;
  const p = 0.55; // longer period = gentler bounce
  const s = p / 4;
  return Math.pow(2, -8 * t) * Math.sin(((t - s) * (2 * Math.PI)) / p) + 1;
}

// Smooth ease-in for global timeline
function easeOutQuad(t: number): number {
  return t * (2 - t);
}

export function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const duration = 1800;
    const start = performance.now();
    let raf: number;

    const tick = (now: number) => {
      const elapsed = now - start;
      const linearT = Math.min(elapsed / duration, 1);
      // Ease the overall timeline so the whole sequence feels smoother
      setProgress(easeOutQuad(linearT) * 100);

      if (linearT < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setFadeOut(true);
        setTimeout(onComplete, 450);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  const items = ["T", "a", "l", "l", "y", "dot"];
  const segmentWidth = 100 / items.length;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        backgroundColor: "#fafafa",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.5s ease",
      }}
    >
      <div className="flex items-baseline">
        {items.map((item, i) => {
          const segStart = i * segmentWidth;
          const segEnd = segStart + segmentWidth;
          const rawFill = progress <= segStart
            ? 0
            : progress >= segEnd
              ? 1
              : (progress - segStart) / segmentWidth;

          const fill = springEase(rawFill);
          // Clamp so overshoot doesn't break layout
          const clampedFill = Math.max(0, Math.min(fill, 1));

          if (item === "dot") {
            const size = 14;
            return (
              <div
                key={i}
                className="relative rounded-full overflow-hidden"
                style={{
                  width: size,
                  height: size,
                  backgroundColor: "rgba(0,0,0,0.07)",
                  marginLeft: 4,
                  marginBottom: 4,
                }}
              >
                <div
                  className="absolute top-0 left-0 w-full"
                  style={{
                    height: `${clampedFill * 100}%`,
                    backgroundColor: "#2563eb",
                    borderRadius: "9999px",
                  }}
                />
              </div>
            );
          }

          // Use generous padding so descenders (y) and ascenders aren't clipped
          const isY = item === "y";

          return (
            <div
              key={i}
              className="relative select-none"
              style={{
                fontSize: 72,
                fontWeight: 700,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                letterSpacing: "-0.03em",
                lineHeight: 1,
                // Generous vertical space; pad right for y's top-right serif
                paddingTop: 8,
                paddingBottom: isY ? 20 : 8,
                paddingRight: isY ? 4 : 0,
                overflow: "hidden",
              }}
            >
              {/* Ghost letter — determines natural width */}
              <span
                aria-hidden
                style={{
                  color: "rgba(0,0,0,0.07)",
                  display: "block",
                }}
              >
                {item}
              </span>

              {/* Filled overlay clipped from top */}
              <span
                className="absolute inset-0"
                style={{
                  clipPath: `inset(0 0 ${(1 - clampedFill) * 100}% 0)`,
                  color: "#171717",
                }}
              >
                <span
                  style={{ display: "block" }}
                >
                  {item}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}