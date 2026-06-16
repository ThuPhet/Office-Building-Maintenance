interface SimpleBarProps {
  label: string;
  value: number;
  max: number;
  suffix?: string;
}

export function SimpleBar({ label, max, suffix = '', value }: SimpleBarProps) {
  const width = max > 0 ? Math.max(4, Math.min(100, (value / max) * 100)) : 0;

  return (
    <div className="simple-bar">
      <div className="simple-bar__meta">
        <span>{label}</span>
        <strong>
          {value}
          {suffix}
        </strong>
      </div>
      <div className="simple-bar__track" aria-hidden="true">
        <span style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
