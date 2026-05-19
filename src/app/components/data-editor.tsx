import { useRef, useState } from "react";
import { Plus, Trash2, RotateCcw, Upload, AlertCircle } from "lucide-react";
import { DataPoint, SAMPLE_DATA } from "./chart-types";
import { getSidebarColors } from "./sidebar-theme";

interface Props {
  data: DataPoint[];
  seriesKeys: string[];
  onChange: (data: DataPoint[]) => void;
  onSeriesKeysChange: (keys: string[]) => void;
  sidebarLight?: boolean;
}

function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const firstLine = lines[0];
  let delimiter = ",";
  if (firstLine.includes("\t")) {
    const tabs = (firstLine.match(/\t/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    if (tabs > commas) delimiter = "\t";
  } else if (firstLine.includes(";") && !firstLine.includes(",")) {
    delimiter = ";";
  }

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);
  return { headers, rows };
}

function detectColumns(headers: string[], rows: string[][]) {
  let labelIdx = 0;
  const numericIndices: number[] = [];

  for (let col = 0; col < headers.length; col++) {
    const values = rows.map((r) => r[col] ?? "").filter((v) => v !== "");
    const allNumeric =
      values.length > 0 && values.every((v) => !isNaN(parseFloat(v)) && isFinite(Number(v)));
    if (allNumeric) {
      numericIndices.push(col);
    }
  }

  if (numericIndices.length === headers.length && headers.length > 1) {
    labelIdx = 0;
    numericIndices.splice(0, 1);
  } else {
    for (let col = 0; col < headers.length; col++) {
      if (!numericIndices.includes(col)) {
        labelIdx = col;
        break;
      }
    }
  }

  if (numericIndices.length === 0) {
    for (let col = 0; col < headers.length; col++) {
      if (col !== labelIdx) numericIndices.push(col);
    }
  }

  return { labelIdx, numericIndices };
}

export function DataEditor({ data, seriesKeys, onChange, onSeriesKeysChange, sidebarLight = false }: Props) {
  const c = getSidebarColors(sidebarLight);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  const updateCell = (rowIdx: number, key: string, value: string) => {
    const newData = data.map((row, i) => {
      if (i !== rowIdx) return row;
      if (key === "name") return { ...row, name: value };
      const num = parseFloat(value);
      return { ...row, [key]: isNaN(num) ? 0 : num };
    });
    onChange(newData);
  };

  const addRow = () => {
    const newRow: DataPoint = { id: crypto.randomUUID(), name: `Item ${data.length + 1}` };
    seriesKeys.forEach((k) => (newRow[k] = Math.floor(Math.random() * 500 + 100)));
    onChange([...data, newRow]);
  };

  const removeRow = (idx: number) => {
    if (data.length <= 1) return;
    onChange(data.filter((_, i) => i !== idx));
  };

  const addSeries = () => {
    const name = `series${seriesKeys.length + 1}`;
    if (seriesKeys.includes(name)) return;
    const newData = data.map((row) => ({ ...row, [name]: Math.floor(Math.random() * 500 + 100) }));
    onChange(newData);
    onSeriesKeysChange([...seriesKeys, name]);
  };

  const removeSeries = (key: string) => {
    if (seriesKeys.length <= 1) return;
    onSeriesKeysChange(seriesKeys.filter((k) => k !== key));
    const newData = data.map((row) => {
      const { [key]: _, ...rest } = row;
      return rest as DataPoint;
    });
    onChange(newData);
  };

  const renameSeries = (oldKey: string, newKey: string) => {
    const trimmed = newKey.trim();
    if (!trimmed || trimmed === oldKey) return;
    if (seriesKeys.includes(trimmed)) return;
    const newKeys = seriesKeys.map((k) => (k === oldKey ? trimmed : k));
    const newData = data.map((row) => {
      const { [oldKey]: val, ...rest } = row;
      return { ...rest, [trimmed]: val } as DataPoint;
    });
    onSeriesKeysChange(newKeys);
    onChange(newData);
  };

  const resetData = () => {
    onChange(SAMPLE_DATA);
    onSeriesKeysChange(["value", "value2"]);
    setCsvError(null);
  };

  const handleCSVImport = (file: File) => {
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text || text.trim().length === 0) {
          setCsvError("File is empty");
          return;
        }

        const { headers, rows } = parseCSV(text);

        if (headers.length < 2) {
          setCsvError("CSV needs at least 2 columns (label + values)");
          return;
        }

        if (rows.length === 0) {
          setCsvError("No data rows found");
          return;
        }

        const { labelIdx, numericIndices } = detectColumns(headers, rows);

        if (numericIndices.length === 0) {
          setCsvError("No numeric columns detected");
          return;
        }

        const newSeriesKeys = numericIndices.map((idx) => {
          let name = headers[idx] || `series${idx}`;
          name = name.replace(/^["']|["']$/g, "").trim();
          return name || `series${idx}`;
        });

        const uniqueKeys: string[] = [];
        const seen = new Set<string>();
        for (const key of newSeriesKeys) {
          let finalKey = key;
          let counter = 2;
          while (seen.has(finalKey)) {
            finalKey = `${key}_${counter}`;
            counter++;
          }
          seen.add(finalKey);
          uniqueKeys.push(finalKey);
        }

        const newData: DataPoint[] = rows.map((row, i) => {
          const label = (row[labelIdx] ?? `Row ${i + 1}`).replace(/^["']|["']$/g, "").trim();
          const point: DataPoint = {
            id: crypto.randomUUID(),
            name: label || `Row ${i + 1}`,
          };
          numericIndices.forEach((colIdx, seriesIdx) => {
            const raw = row[colIdx] ?? "";
            const cleaned = raw.replace(/[^0-9.\-eE]/g, "");
            const num = parseFloat(cleaned);
            point[uniqueKeys[seriesIdx]] = isNaN(num) ? 0 : num;
          });
          return point;
        });

        if (newData.length === 0) {
          setCsvError("Could not parse any data rows");
          return;
        }

        onSeriesKeysChange(uniqueKeys);
        onChange(newData);
      } catch {
        setCsvError("Failed to parse CSV file");
      }
    };
    reader.onerror = () => {
      setCsvError("Failed to read file");
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleCSVImport(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith(".csv") || file.name.endsWith(".tsv") || file.type === "text/csv" || file.type === "text/tab-separated-values")) {
      handleCSVImport(file);
    } else if (file) {
      setCsvError("Please upload a CSV or TSV file");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="flex flex-col gap-4" onDrop={handleDrop} onDragOver={handleDragOver}>
      <div className="flex items-center justify-between">
        <span style={{ fontSize: 13, color: c.text }}>Data</span>
        <button
          onClick={resetData}
          className="flex items-center gap-1 cursor-pointer transition-colors sb-hover sb-text-hover px-2 py-1 rounded-md"
          style={{ fontSize: 12, color: c.textMuted }}
        >
          <RotateCcw size={11} /> Reset
        </button>
      </div>

      {/* CSV Import Zone */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.tsv,text/csv,text/tab-separated-values"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center justify-center gap-2 w-full py-3 rounded-lg border border-dashed transition-colors cursor-pointer sb-hover"
        style={{
          borderColor: c.borderColor,
          backgroundColor: c.accent,
          fontSize: 12,
          color: c.textMuted,
        }}
      >
        <Upload size={14} />
        Import CSV or drop file here
      </button>

      {csvError && (
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg"
          style={{ backgroundColor: "rgba(239,68,68,0.12)", fontSize: 12, color: "#f87171" }}
        >
          <AlertCircle size={13} className="shrink-0" />
          {csvError}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg" style={{ border: `1px solid ${c.borderColor}` }}>
        <table className="w-full" style={{ fontSize: 12 }}>
          <thead>
            <tr style={{ backgroundColor: c.accent }}>
              <th className="px-3 py-2 text-left" style={{ fontWeight: 400, color: c.textMuted }}>Label</th>
              {seriesKeys.map((key) => (
                <th key={key} className="px-1.5 py-1 text-left" style={{ fontWeight: 400, color: c.textMuted }}>
                  <div className="flex items-center gap-1">
                    <input
                      defaultValue={key}
                      key={key}
                      onBlur={(e) => renameSeries(key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                      }}
                      className="w-full min-w-0 px-1.5 py-0.5 rounded-md bg-transparent outline-none transition-all cursor-text"
                      style={{ fontSize: 12, color: c.inputText }}
                    />
                    {seriesKeys.length > 1 && (
                      <button
                        onClick={() => removeSeries(key)}
                        className="shrink-0 hover:text-red-400 cursor-pointer transition-colors"
                        style={{ color: c.textSubtle }}
                      >
                        <Trash2 size={10} />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {data.map((row, i) => (
              <tr key={row.id} className="sb-row-hover" style={{ borderTop: `1px solid ${c.divider}` }}>
                <td className="px-1.5 py-0.5">
                  <input
                    value={row.name}
                    onChange={(e) => updateCell(i, "name", e.target.value)}
                    className="w-full px-1.5 py-1 rounded-md bg-transparent outline-none transition-all"
                    style={{ fontSize: 12, color: c.inputText }}
                  />
                </td>
                {seriesKeys.map((key) => (
                  <td key={key} className="px-1.5 py-0.5">
                    <input
                      type="number"
                      value={row[key] ?? 0}
                      onChange={(e) => updateCell(i, key, e.target.value)}
                      className="w-full px-1.5 py-1 rounded-md bg-transparent outline-none transition-all"
                      style={{ fontSize: 12, color: c.inputText }}
                    />
                  </td>
                ))}
                <td className="px-1">
                  <button
                    onClick={() => removeRow(i)}
                    className="hover:text-red-400 cursor-pointer p-1 transition-colors sb-text-hover"
                    style={{ color: c.textSubtle }}
                  >
                    <Trash2 size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex gap-2">
        <button
          onClick={addRow}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors cursor-pointer sb-hover sb-text-hover"
          style={{ fontSize: 12, color: c.textMuted, border: `1px solid ${c.borderColor}` }}
        >
          <Plus size={13} /> Row
        </button>
        <button
          onClick={() => addSeries()}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 transition-colors cursor-pointer sb-hover sb-text-hover"
          style={{ fontSize: 12, color: c.textMuted, border: `1px solid ${c.borderColor}` }}
        >
          <Plus size={13} /> Series
        </button>
      </div>
    </div>
  );
}