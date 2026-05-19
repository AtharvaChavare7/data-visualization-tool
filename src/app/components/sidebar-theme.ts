/** Sidebar theme colors — inverted from the main app theme */
export function getSidebarColors(sidebarLight: boolean) {
  return sidebarLight
    ? {
        // Light sidebar (when app is dark mode)
        text: "#171717",
        textMuted: "#737373",
        textSubtle: "#a3a3a3",
        inputBg: "rgba(0,0,0,0.04)",
        inputBorder: "rgba(0,0,0,0.08)",
        inputText: "#404040",
        divider: "rgba(0,0,0,0.06)",
        hoverBg: "rgba(0,0,0,0.04)",
        activeBg: "rgba(0,0,0,0.08)",
        activeText: "#171717",
        toggleOn: "rgba(0,0,0,0.20)",
        toggleOff: "rgba(0,0,0,0.06)",
        toggleDot: "#ffffff",
        toggleDotOff: "#a3a3a3",
        borderColor: "rgba(0,0,0,0.08)",
        accent: "rgba(0,0,0,0.06)",
      }
    : {
        // Dark sidebar (when app is light mode)
        text: "#ffffff",
        textMuted: "#737373",
        textSubtle: "#525252",
        inputBg: "rgba(255,255,255,0.06)",
        inputBorder: "rgba(255,255,255,0.08)",
        inputText: "#d4d4d4",
        divider: "rgba(255,255,255,0.06)",
        hoverBg: "rgba(255,255,255,0.05)",
        activeBg: "rgba(255,255,255,0.15)",
        activeText: "#ffffff",
        toggleOn: "rgba(255,255,255,0.25)",
        toggleOff: "rgba(255,255,255,0.08)",
        toggleDot: "#ffffff",
        toggleDotOff: "#737373",
        borderColor: "rgba(255,255,255,0.08)",
        accent: "rgba(255,255,255,0.04)",
      };
}
