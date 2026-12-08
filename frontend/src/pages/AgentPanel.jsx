import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AgentPanel = () => {
  const { role } = useAuth();

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  return (
    <main className="page-shell">
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Operations Console</p>
          <h1 className="page-title">Agent Dispatch Desk</h1>
          <p className="page-subtitle">
            Manage parcel status transitions and hub availability.
          </p>
        </div>
      </div>

      <section className="surface-card">
        <h2>Status Updates Queue</h2>
        <p className="page-subtitle">
          Agent status updates follow the strict dispatch flow: booked &rarr; in-transit
          &rarr; out-for-delivery &rarr; delivered. Use the API endpoint{' '}
          <code>PATCH /api/v1/parcels/:id/status</code> or <code>PATCH /api/v1/hubs/:id</code>{' '}
          to advance shipments and toggle hub operational status.
        </p>
      </section>
    </main>
  );
};

export default AgentPanel;
