const STATUS_STYLES = {
  booked: {
    backgroundColor: '#E7F0FA',
    color: '#1E4E79',
    borderColor: '#C5DAEF',
  },
  'in-transit': {
    backgroundColor: '#FDF0E2',
    color: '#9A4A12',
    borderColor: '#F3D3B3',
  },
  'out-for-delivery': {
    backgroundColor: '#F2EAF7',
    color: '#5C3378',
    borderColor: '#DECBE9',
  },
  delivered: {
    backgroundColor: '#E6F2EC',
    color: '#215740',
    borderColor: '#C2DEC9',
  },
  cancelled: {
    backgroundColor: '#EFECE6',
    color: '#5B554C',
    borderColor: '#DAD3C7',
  },
};

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) => {
  const pillStyle = STATUS_STYLES[status] || STATUS_STYLES.cancelled;

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-id-group">
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking">{trackingId}</h3>
        </div>

        <div className="parcel-badges">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span className="status-pill" style={pillStyle}>
            {status}
          </span>
        </div>
      </div>

      <dl className="parcel-meta">
        <div>
          <dt>Destination</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd className="tabular">{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd className="tabular parcel-charge">₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-cancel"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
};

export default ParcelCard;
