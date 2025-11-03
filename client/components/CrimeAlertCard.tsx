import { AlertTriangle, MapPin, Clock } from "lucide-react";
import "./CrimeAlertCard.css";

interface Crime {
  id: string;
  type: string;
  location: string;
  priority: "critical" | "high" | "medium" | "low";
  timestamp: string;
  description: string;
  status: "new" | "assigned" | "in_progress" | "resolved";
  assignedTo?: string;
}

interface CrimeAlertCardProps {
  crime: Crime;
  onAssignOfficer: () => void;
  onViewDetails: () => void;
}

export default function CrimeAlertCard({
  crime,
  onAssignOfficer,
  onViewDetails,
}: CrimeAlertCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "new":
        return "status-new";
      case "assigned":
        return "status-assigned";
      case "in_progress":
        return "status-in-progress";
      case "resolved":
        return "status-resolved";
      default:
        return "status-new";
    }
  };

  return (
    <div className={`crime-alert-card priority-${crime.priority}`}>
      <div className="crime-header">
        <div className="crime-type">
          <AlertTriangle size={18} />
          <h4>{crime.type}</h4>
        </div>
        <span className={`crime-status ${getStatusColor(crime.status)}`}>
          {crime.status.replace("_", " ")}
        </span>
      </div>
      <p className="crime-description">{crime.description}</p>
      <div className="crime-details">
        <div className="crime-detail">
          <MapPin size={14} />
          <span>{crime.location}</span>
        </div>
        <div className="crime-detail">
          <Clock size={14} />
          <span>{crime.timestamp}</span>
        </div>
      </div>
      <div className="crime-actions">
        <button className="action-btn primary" onClick={onAssignOfficer}>
          Assign Officer
        </button>
        <button className="action-btn secondary" onClick={onViewDetails}>
          View Details
        </button>
      </div>
    </div>
  );
}
