import { Sun, Moon } from "lucide-react";
import { useTheme } from "./theme-context";
import { motion, AnimatePresence } from "motion/react";
import { soundLightMode, soundDarkMode } from "./sounds";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  const handleClick = (e: React.MouseEvent) => {
    // Play sound for the mode we're switching TO
    if (isDark) {
      soundLightMode();
    } else {
      soundDarkMode();
    }
    toggleTheme(e);
  };

  return (
    <button
      onClick={handleClick}
      className="relative flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer overflow-hidden hover:opacity-80"
      style={{
        backgroundColor: isDark ? "#262626" : "#ffffff",
        borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
      }}
      aria-label="Toggle theme"
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === "light" ? (
          <motion.div
            key="sun"
            initial={{ rotate: -90, scale: 0, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <Sun size={16} style={{ color: "#737373" }} />
          </motion.div>
        ) : (
          <motion.div
            key="moon"
            initial={{ rotate: 90, scale: 0, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <Moon size={16} style={{ color: "#e5e5e5" }} />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}