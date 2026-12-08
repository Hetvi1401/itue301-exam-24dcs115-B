import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const getTodayISO = () => new Date().toISOString().slice(0, 10);

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedApptNo, setBookedApptNo] = useState('');

  useEffect(() => {
    let active = true;

    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const { data } = await api.get('/doctors');
        if (!active) return;
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch {
        if (active) {
          setError('Unable to load doctors list. Please try again.');
        }
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };

    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render from selected doctor and visitType (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedApptNo('');
    setSubmitting(true);

    try {
      const { data } = await api.post(
        '/appointments',
        { doctorId, date, timeSlot, visitType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBookedApptNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        err.response?.data?.message || 'Could not book appointment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="booking-layout">
      <div className="panel">
        <h1>Book an Appointment</h1>
        <p className="subtitle">
          Choose your specialist, preferred slot, and consultation mode.
        </p>

        {loadingDoctors ? (
          <div className="loading-box">Loading available doctors...</div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="alert alert-error">{error}</div>}
            {bookedApptNo && (
              <div className="alert alert-success">
                Appointment booked! Your appointment number is{' '}
                <strong>{bookedApptNo}</strong>.
              </div>
            )}

            <label className="field">
              <span>Doctor</span>
              <select
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="" disabled>
                  Select a doctor
                </option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-row">
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={date}
                  min={getTodayISO()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>Time Slot</span>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span>Visit Type</span>
              <select
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">In-Person Consultation</option>
                <option value="video">Video Consultation (20% off)</option>
              </select>
            </label>

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>

      <aside className="summary-card">
        <h2>Visit Summary</h2>
        <p className="muted">Live consultation estimate before confirmation</p>

        <div className="summary-rows">
          <div className="summary-row">
            <span>Specialist</span>
            <strong>{selectedDoctor ? selectedDoctor.name : '—'}</strong>
          </div>
          <div className="summary-row">
            <span>Department</span>
            <strong>{selectedDoctor ? selectedDoctor.specialization : '—'}</strong>
          </div>
          <div className="summary-row">
            <span>Date &amp; Slot</span>
            <strong>
              {date} · {timeSlot}
            </strong>
          </div>
          <div className="summary-row">
            <span>Visit Type</span>
            <strong>{visitType === 'video' ? 'Video (20% off)' : 'In-Person'}</strong>
          </div>
        </div>

        <div className="fee-banner">
          <span>Payable fee: ₹{payableFee}</span>
        </div>
      </aside>
    </section>
  );
}
