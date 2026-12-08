import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BookParcelPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('2');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    let active = true;
    const loadHubs = async () => {
      try {
        const res = await apiRequest('/hubs');
        if (!active) return;
        const operationalHubs = (res.data || []).filter((hub) => hub.isOperational);
        setHubs(operationalHubs);
        if (operationalHubs.length > 0) {
          setOriginHubId(operationalHubs[0]._id);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load dispatch hubs.');
        }
      } finally {
        if (active) setHubsLoading(false);
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  const numericWeight = Number(weightKg);
  const hasValidWeight = Number.isFinite(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const baseCharge = hasValidWeight ? 50 + 20 * numericWeight : 0;
  const estimate = hasValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');

    if (!originHubId) {
      setError('Please select an operational origin hub.');
      return;
    }
    if (!destinationCity.trim()) {
      setError('Destination city is required.');
      return;
    }
    if (!Number.isFinite(numericWeight) || numericWeight < 0.1 || numericWeight > 30) {
      setError('Weight must be between 0.1 kg and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        },
      });
      setBookedTrackingId(res.trackingId || res.data?.trackingId || '');
      setDestinationCity('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Could not book parcel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-shell">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">New Dispatch</p>
          <h1 className="page-title">Book a parcel</h1>
          <p className="page-subtitle">
            Charges are calculated by weight and service tier on the server.
          </p>
        </div>
      </div>

      <div className="book-grid">
        <section className="surface-card">
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field-group">
              <label htmlFor="origin-hub">Origin hub</label>
              <select
                id="origin-hub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading || hubs.length === 0}
              >
                {hubsLoading && <option value="">Loading operational hubs…</option>}
                {!hubsLoading && hubs.length === 0 && (
                  <option value="">No operational hubs available</option>
                )}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city} — {hub.pincode})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="destination-city">Destination city</label>
              <input
                id="destination-city"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Pune"
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="weight-kg">Weight (kg)</label>
              <input
                id="weight-kg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
              <span className="field-hint">Allowed range: 0.1 kg to 30 kg</span>
            </div>

            <div className="field-group">
              <label htmlFor="service-type">Service tier</label>
              <select
                id="service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard (1.0&times;)</option>
                <option value="express">Express (1.5&times;)</option>
              </select>
            </div>

            {error && <div className="alert-error">{error}</div>}

            {bookedTrackingId && (
              <div className="alert-success">
                <h3>Parcel booked successfully</h3>
                <p>
                  Tracking ID: <strong className="tabular">{bookedTrackingId}</strong>
                </p>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || hubsLoading || hubs.length === 0}
            >
              {submitting ? 'Booking parcel…' : 'Confirm booking'}
            </button>
          </form>
        </section>

        <aside className="estimate-box">
          <p className="page-eyebrow">Tariff Preview</p>
          <p className="estimate-amount tabular">
            Estimated charge: ₹{hasValidWeight ? estimate : '—'}
          </p>
          <div className="estimate-breakdown tabular">
            <div>Base fee: ₹50</div>
            <div>
              Weight fee: ₹20 &times; {hasValidWeight ? numericWeight : 0} kg = ₹
              {hasValidWeight ? Math.round(20 * numericWeight) : 0}
            </div>
            <div>Multiplier: {serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</div>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default BookParcelPage;
