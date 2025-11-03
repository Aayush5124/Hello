import { LucideIcon } from "lucide-react";
import "./KPICard.css";

interface KPICardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  color: "critical" | "accent" | "success";
  change?: number;
}

export default function KPICard({
  title,
  value,
  icon: Icon,
  color,
  change,
}: KPICardProps) {
  const isPositive = change ? change > 0 : false;

  return (
    <div className={`kpi-card kpi-${color}`}>
      <div className="kpi-icon">
        <Icon size={24} />
      </div>
      <div className="kpi-content">
        <p className="kpi-title">{title}</p>
        <div className="kpi-value-wrapper">
          <h3 className="kpi-value">{value}</h3>
          {change !== undefined && (
            <span className={`kpi-change ${isPositive ? "positive" : "negative"}`}>
              {isPositive ? "+" : ""}{change}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
