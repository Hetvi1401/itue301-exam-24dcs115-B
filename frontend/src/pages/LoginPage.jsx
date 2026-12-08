import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        await api.post('/auth/register', { name, email, password, phone });
        setSuccessMsg('Registration successful! Please sign in.');
        setIsRegister(false);
        setPassword('');
      } else {
        const { data } = await api.post('/auth/login', { email, password });
        login(data.user, data.token);
        if (data.user?.role === 'doctor') {
          navigate('/doctor');
        } else {
          navigate('/book');
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Authentication failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="panel auth-card">
        <h1>{isRegister ? 'Patient Registration' : 'MediSlot Sign In'}</h1>
        <p className="subtitle">
          {isRegister
            ? 'Create a patient account to book clinic or video consultations.'
            : 'Access your appointments or doctor consultation panel.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegister && (
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Hetvi Shah"
                required
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>

          {isRegister && (
            <label className="field">
              <span>Phone (10 digits)</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                pattern="\d{10}"
                required
              />
            </label>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Register' : 'Sign In'}
          </button>
        </form>

        <div className="auth-toggle">
          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegister((prev) => !prev);
              setError('');
              setSuccessMsg('');
            }}
          >
            {isRegister
              ? 'Already have an account? Sign In'
              : 'New patient? Register here'}
          </button>
        </div>
      </div>
    </section>
  );
}
