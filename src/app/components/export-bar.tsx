import { Download, Copy, Check } from "lucide-react";
import { useState } from "react";
import { soundCopy, soundExport } from "./sounds";

interface Props {
  getSVG: () => string | null;
  isDark?: boolean;
}

export function ExportBar({ getSVG, isDark = false }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const svg = getSVG();
    if (!svg) return;
    soundCopy();
    try {
      await navigator.clipboard.writeText(svg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = svg;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const svg = getSVG();
    if (!svg) return;
    soundExport();
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chart.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleCopy}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer hover:opacity-80"
        style={{
          fontSize: 13,
          backgroundColor: isDark ? "#262626" : "#ffffff",
          border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.08)",
        }}
      >
        {copied ? (
          <>
            <Check size={15} style={{ color: isDark ? "#e5e5e5" : "#171717" }} />
            <span style={{ color: isDark ? "#e5e5e5" : "#171717" }}>Copied</span>
          </>
        ) : (
          <>
            <Copy size={15} style={{ color: isDark ? "#a3a3a3" : "#a3a3a3" }} />
            <span style={{ color: isDark ? "#d4d4d4" : "#525252" }}>Copy SVG</span>
          </>
        )}
      </button>
      <button
        onClick={handleDownload}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl transition-all cursor-pointer hover:opacity-85"
        style={{
          fontSize: 13,
          backgroundColor: isDark ? "#e5e5e5" : "#171717",
          color: isDark ? "#171717" : "#ffffff",
        }}
      >
        <Download size={15} />
        Export SVG
      </button>
    </div>
  );
}