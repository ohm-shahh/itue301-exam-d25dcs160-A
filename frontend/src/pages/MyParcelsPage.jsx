import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const MyParcelsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    let active = true;

    const fetchParcels = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest('/parcels/my', { token });
        if (active) {
          setParcels(res.data || []);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/');
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const target = parcels.find((p) => p.trackingId === trackingId);
    if (!target) return;

    setError('');
    try {
      const res = await apiRequest(`/parcels/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });
      const updated = res.data;
      setParcels((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.message || 'Could not cancel parcel.');
    }
  };

  const visibleParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <main className="page-shell">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Shipment Ledger</p>
          <h1 className="page-title">My parcels</h1>
          <p className="page-subtitle">
            Track active dispatches or cancel bookings before pickup.
          </p>
        </div>

        <div className="filter-bar">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <div className="empty-state">Loading your parcels…</div>}

      {!loading && error && <div className="alert-error">{error}</div>}

      {!loading && !error && visibleParcels.length === 0 && (
        <div className="empty-state">
          <p>
            {statusFilter === 'All'
              ? 'You have not booked any parcels yet.'
              : `No parcels with status "${statusFilter}".`}
          </p>
          {statusFilter === 'All' && (
            <Link to="/book" className="nav-link active">
              Book your first parcel
            </Link>
          )}
        </div>
      )}

      {!loading && !error && visibleParcels.length > 0 && (
        <section className="parcels-grid">
          {visibleParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </section>
      )}
    </main>
  );
};

export default MyParcelsPage;
