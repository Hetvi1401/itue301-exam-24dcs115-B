const STATUS_COLORS = {
  booked: { background: '#dbeafe', color: '#1d4ed8', border: '#93c5fd', accent: '#2563eb' },
  'checked-in': { background: '#ccfbf1', color: '#0f766e', border: '#5eead4', accent: '#0d9488' },
  'in-consultation': { background: '#ffedd5', color: '#c2410c', border: '#fdba74', accent: '#ea580c' },
  completed: { background: '#dcfce7', color: '#15803d', border: '#86efac', accent: '#16a34a' },
  cancelled: { background: '#f3f4f6', color: '#4b5563', border: '#d1d5db', accent: '#9ca3af' },
};

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return 'N/A';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  const dd = String(parsed.getUTCDate()).padStart(2, '0');
  const mm = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeStyle = STATUS_COLORS[status] || STATUS_COLORS.cancelled;

  return (
    <article
      className="appointment-card"
      style={{ borderLeftColor: badgeStyle.accent }}
    >
      <div className="card-header">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{
              backgroundColor: badgeStyle.background,
              color: badgeStyle.color,
              borderColor: badgeStyle.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="card-details">
        <div>
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div>
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div>
          <span className="detail-label">Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
