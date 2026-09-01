export interface BarDatum {
  label: string;
  value: number;
}

// Small, dependency-free bar chart. Values are shown via a native <title>
// tooltip (accessible, no extra JS state) and every bar keeps a minimum
// visible height so a 0 value still reads as a bar, not a gap.
export function BarChart({ data, color = 'var(--accent)', height = 120, formatValue }: { data: BarDatum[]; color?: string; height?: number; formatValue?: (v: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const labelStride = Math.max(1, Math.ceil(data.length / 10));

  return (
    <div className="ui-barchart" style={{ height }}>
      <div className="ui-barchart-bars">
        {data.map((d, i) => {
          const pct = Math.max(2, Math.round((d.value / max) * 100));
          return (
            <div key={i} className="ui-barchart-bar-col" title={`${d.label}: ${formatValue ? formatValue(d.value) : d.value}`}>
              <div className="ui-barchart-bar" style={{ height: `${pct}%`, background: color }} />
            </div>
          );
        })}
      </div>
      <div className="ui-barchart-labels">
        {data.map((d, i) => (
          <span key={i} className="ui-barchart-label">{i % labelStride === 0 ? d.label : ''}</span>
        ))}
      </div>
      <style>{`
        .ui-barchart { display: flex; flex-direction: column; }
        .ui-barchart-bars { flex: 1; display: flex; align-items: flex-end; gap: 3px; }
        .ui-barchart-bar-col { flex: 1; display: flex; align-items: flex-end; height: 100%; min-width: 2px; }
        .ui-barchart-bar { width: 100%; border-radius: 3px 3px 0 0; transition: height 0.3s ease; }
        .ui-barchart-labels { display: flex; gap: 3px; margin-top: 6px; }
        .ui-barchart-label { flex: 1; text-align: center; font-size: 9px; color: var(--text-muted); white-space: nowrap; overflow: hidden; }
      `}</style>
    </div>
  );
}
