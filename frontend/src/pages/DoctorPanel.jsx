import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { user } = useAuth();

  return (
    <section className="page-container">
      <div className="panel">
        <h1>Doctor Consultation Panel</h1>
        <p className="subtitle">
          Signed in as <strong>{user?.name || 'Doctor'}</strong>. Manage patient visit
          status transitions and doctor availability.
        </p>

        <div className="placeholder-box">
          <h2>Appointment Status Workflow</h2>
          <p>
            Status updates progress strictly forward:{' '}
            <code>booked → checked-in → in-consultation → completed</code>.
          </p>
          <p className="muted">
            Use <code>PATCH /api/v1/appointments/:id/status</code> or{' '}
            <code>PATCH /api/v1/doctors/:id</code> to update visit status and
            availability.
          </p>
        </div>
      </div>
    </section>
  );
}
