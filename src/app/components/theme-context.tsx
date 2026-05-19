import { createContext, useContext, useState, useCallback, useRef } from "react";

type Theme = "light" | "dark";

type TransitionPhase = "idle" | "expanding" | "revealing";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (e: React.MouseEvent) => void;
  isTransitioning: boolean;
  transitionOrigin: { x: number; y: number } | null;
  transitionTarget: Theme | null;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  isTransitioning: false,
  transitionOrigin: null,
  transitionTarget: null,
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [phase, setPhase] = useState<TransitionPhase>("idle");
  const [transitionOrigin, setTransitionOrigin] = useState<{ x: number; y: number } | null>(null);
  const [transitionTarget, setTransitionTarget] = useState<Theme | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const toggleTheme = useCallback(
    (e: React.MouseEvent) => {
      if (phase !== "idle") return;

      const x = e.clientX;
      const y = e.clientY;
      const nextTheme = theme === "light" ? "dark" : "light";

      setTransitionOrigin({ x, y });
      setTransitionTarget(nextTheme);
      setPhase("expanding");

      const maxDist = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      requestAnimationFrame(() => {
        const overlay = overlayRef.current;
        if (!overlay) {
          setTheme(nextTheme);
          setPhase("idle");
          setTransitionOrigin(null);
          setTransitionTarget(null);
          return;
        }

        // Phase 1: Expand the bubble to cover the entire screen
        const expandAnimation = overlay.animate(
          [
            { clipPath: `circle(0px at ${x}px ${y}px)` },
            { clipPath: `circle(${maxDist}px at ${x}px ${y}px)` },
          ],
          {
            duration: 550,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            fill: "forwards",
          }
        );

        expandAnimation.onfinish = () => {
          // Phase 2: Bubble now covers everything — swap the theme behind it
          setTheme(nextTheme);
          setPhase("revealing");

          // Give React a frame to re-render the new theme behind the overlay
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              // Phase 3: Fade out the overlay to reveal the new theme
              const fadeAnimation = overlay.animate(
                [{ opacity: 1 }, { opacity: 0 }],
                {
                  duration: 300,
                  easing: "cubic-bezier(0.4, 0, 0.2, 1)",
                  fill: "forwards",
                }
              );

              fadeAnimation.onfinish = () => {
                setPhase("idle");
                setTransitionOrigin(null);
                setTransitionTarget(null);
              };
            });
          });
        };
      });
    },
    [theme, phase]
  );

  const isTransitioning = phase !== "idle";

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isTransitioning, transitionOrigin, transitionTarget }}>
      <div className="relative size-full">
        {children}

        {/* Transition overlay — the bubble that spreads then fades */}
        {isTransitioning && transitionOrigin && transitionTarget && (
          <div
            ref={overlayRef}
            className="fixed inset-0 pointer-events-none"
            style={{
              zIndex: 9998,
              backgroundColor: transitionTarget === "dark" ? "#171717" : "#f5f5f5",
              clipPath: `circle(0px at ${transitionOrigin.x}px ${transitionOrigin.y}px)`,
            }}
          />
        )}
      </div>
    </ThemeContext.Provider>
  );
}
