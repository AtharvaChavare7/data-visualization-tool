import { useState, useRef } from "react";
import { ChartConfig } from "./chart-types";
import { getSidebarColors } from "./sidebar-theme";
import { Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { soundStyleTransfer } from "./sounds";

interface Props {
  onApplyStyle: (updates: Partial<ChartConfig>) => void;
  sidebarLight?: boolean;
}

// Helper function to extract dominant colors from an image
function extractColorsFromImage(img: HTMLImageElement): string[] {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  // Resize to small size for faster processing
  const size = 100;
  canvas.width = size;
  canvas.height = size;
  ctx.drawImage(img, 0, 0, size, size);

  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;
  const colorMap: { [key: string]: number } = {};

  // Sample every few pixels
  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    // Skip transparent or very light/dark pixels
    if (a < 128 || (r > 240 && g > 240 && b > 240) || (r < 20 && g < 20 && b < 20)) {
      continue;
    }

    // Round to reduce color variations
    const rr = Math.round(r / 30) * 30;
    const gg = Math.round(g / 30) * 30;
    const bb = Math.round(b / 30) * 30;
    const key = `${rr},${gg},${bb}`;

    colorMap[key] = (colorMap[key] || 0) + 1;
  }

  // Sort by frequency and get top colors
  const sortedColors = Object.entries(colorMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([color]) => {
      const [r, g, b] = color.split(",").map(Number);
      return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    });

  return sortedColors;
}

// Helper to detect if image looks like it has a dark or light background
function detectBackgroundColor(img: HTMLImageElement): string {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return "#ffffff";

  canvas.width = 50;
  canvas.height = 50;
  ctx.drawImage(img, 0, 0, 50, 50);

  // Sample corners to guess background
  const corners = [
    ctx.getImageData(0, 0, 1, 1).data,
    ctx.getImageData(49, 0, 1, 1).data,
    ctx.getImageData(0, 49, 1, 1).data,
    ctx.getImageData(49, 49, 1, 1).data,
  ];

  let totalR = 0, totalG = 0, totalB = 0;
  corners.forEach(pixel => {
    totalR += pixel[0];
    totalG += pixel[1];
    totalB += pixel[2];
  });

  const avgR = Math.round(totalR / 4);
  const avgG = Math.round(totalG / 4);
  const avgB = Math.round(totalB / 4);

  return `#${((1 << 24) + (avgR << 16) + (avgG << 8) + avgB).toString(16).slice(1)}`;
}

export function StyleTransfer({ onApplyStyle, sidebarLight = false }: Props) {
  const c = getSidebarColors(sidebarLight);
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) handleFileSelect(file);
        break;
      }
    }
  };

  const analyzeAndApply = async () => {
    if (!image) return;

    setIsAnalyzing(true);

    // Load image and analyze
    const img = new Image();
    img.onload = () => {
      // Extract styling from the image
      const colors = extractColorsFromImage(img);
      const backgroundColor = detectBackgroundColor(img);

      // Detect aspect ratio to suggest dimensions
      const aspectRatio = img.width / img.height;
      let width = 600;
      let height = 400;
      
      if (aspectRatio > 1.8) {
        width = 800;
        height = 400;
      } else if (aspectRatio < 1.2) {
        width = 500;
        height = 500;
      }

      // Apply extracted styles
      const styleUpdates: Partial<ChartConfig> = {
        colors: colors.slice(0, 6),
        backgroundColor,
        width,
        height,
      };

      // Simulate AI processing delay
      setTimeout(() => {
        onApplyStyle(styleUpdates);
        setIsAnalyzing(false);
        setImage(null); // Clear image after applying
        
        // Show success toast
        soundStyleTransfer();
        toast.success("Style applied successfully!", {
          description: `Extracted ${colors.length} colors and updated dimensions`,
        });
      }, 800);
    };

    img.src = image;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Sparkles size={14} style={{ color: c.text }} />
        <span style={{ fontSize: 13, fontWeight: 500, color: c.text }}>
          AI Style Transfer
        </span>
      </div>

      <div
        className="text-xs"
        style={{ color: c.textMuted, lineHeight: 1.5 }}
      >
        Upload an image of any chart or data viz to automatically extract and apply its visual style.
      </div>

      {!image ? (
        <div
          ref={dropZoneRef}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onPaste={handlePaste}
          tabIndex={0}
          className="relative rounded-lg border-2 border-dashed transition-all cursor-pointer group sb-hover"
          style={{
            borderColor: c.divider,
            backgroundColor: c.accent,
            padding: "24px 16px",
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileSelect(file);
            }}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-3">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center transition-colors"
              style={{
                backgroundColor: c.inputBg,
                color: c.textMuted,
              }}
            >
              <Upload size={20} />
            </div>

            <div className="text-center">
              <div style={{ fontSize: 13, color: c.text, marginBottom: 4 }}>
                Drop image here or click to upload
              </div>
              <div style={{ fontSize: 11, color: c.textMuted }}>
                You can also paste (Cmd+V) an image
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div
            className="relative rounded-lg overflow-hidden"
            style={{
              backgroundColor: c.accent,
              border: `1px solid ${c.divider}`,
            }}
          >
            <img
              src={image}
              alt="Uploaded chart"
              className="w-full h-auto object-contain"
              style={{ maxHeight: 200 }}
            />
            <button
              onClick={() => setImage(null)}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer"
              style={{
                backgroundColor: sidebarLight ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.7)",
                color: "#ffffff",
              }}
            >
              <X size={14} />
            </button>
          </div>

          <button
            onClick={analyzeAndApply}
            disabled={isAnalyzing}
            className="w-full py-2.5 rounded-lg font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 sb-hover-strong"
            style={{
              fontSize: 13,
              backgroundColor: sidebarLight ? "#0a0a0a" : "#ffffff",
              color: sidebarLight ? "#ffffff" : "#0a0a0a",
            }}
          >
            {isAnalyzing ? (
              <>
                <div
                  className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
                  style={{ borderTopColor: "transparent" }}
                />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Apply Style
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}