export const statusLabels = {
  arrived: 'Arrived', notified: 'Notified', unclaimed: 'Unclaimed', collected: 'Collected', returned: 'Returned',
};

const dateFormat = new Intl.DateTimeFormat('en-PK', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi',
});

export function ParcelTime({ value }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

const confirmations = {
  delete: ['Delete this mistaken arrival? Its activity history will be kept.', 'Confirm deletion'],
  return: ['Return this parcel to sender?', 'Confirm return'],
};

function ActionPanel({ id, action, onAction, onClose, busy, error }) {
  const verify = action === 'collect';
  return (
    <form className="action-panel" id={`${id}-action`} onSubmit={(event) => {
      event.preventDefault();
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      onAction(action, id, verify ? fields : undefined);
    }}>
      {verify ? <div className="code-field">
        <label htmlFor={`${id}-code`}>Pickup code</label>
        <input id={`${id}-code`} name="code" autoFocus autoComplete="off" autoCapitalize="characters"
          spellCheck={false} required minLength={6} maxLength={6} pattern="[A-Za-z0-9]{6}" />
      </div> : <p>{confirmations[action][0]}</p>}
      {error && <p role="alert" className="message error">{error}</p>}
      <div className="button-row">
        <button className="primary" disabled={busy} autoFocus={!verify}>
          {verify ? 'Verify and collect' : confirmations[action][1]}
        </button>
        <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export function ParcelCard({ parcel, staff, busy, panel, onPanel, onAction, onEdit, actionError }) {
  const { id, status, pickupToday, arrivedAt, collectedAt, returnedAt, notifiedAt } = parcel;
  const ready = ['notified', 'unclaimed'].includes(status);
  const activePanel = panel?.id === id ? panel.action : '';

  function panelButton(action, label) {
    return <button disabled={busy} id={`${id}-${action}`} aria-expanded={activePanel === action}
      aria-controls={activePanel === action ? `${id}-action` : undefined} onClick={() => onPanel(id, action)}>{label}</button>;
  }

  return (
    <li className="parcel">
      <article aria-labelledby={`${id}-title`}>
        <div className="parcel-header">
          <div>
            <span className="parcel-id">{id}</span>
            <h4 id={`${id}-title`} tabIndex={-1}>{staff ? parcel.recipient : parcel.courier}</h4>
          </div>
          <div className="badges">
            {pickupToday && staff && <span className="badge planned">Pickup today</span>}
            <span className={`badge ${status}`}>{statusLabels[status]}</span>
          </div>
        </div>
        <dl className="parcel-details">
          {staff && <div><dt>Student ID</dt><dd className="mono">{parcel.studentId}</dd></div>}
          {staff && <div><dt>Courier</dt><dd>{parcel.courier}</dd></div>}
          <div><dt>Tracking</dt><dd className="mono">{parcel.tracking}</dd></div>
          <div><dt>Arrived</dt><dd><ParcelTime value={arrivedAt} /></dd></div>
          {notifiedAt && status === 'notified' && <div><dt>Notified</dt><dd><ParcelTime value={notifiedAt} /></dd></div>}
          {collectedAt && <div><dt>Collected</dt><dd><ParcelTime value={collectedAt} /></dd></div>}
          {returnedAt && <div><dt>Returned</dt><dd><ParcelTime value={returnedAt} /></dd></div>}
        </dl>
        {staff && parcel.note && <p className="parcel-note">{parcel.note}</p>}
        {staff && status === 'arrived' && <div className="button-row parcel-actions">
          <button className="primary" disabled={busy} onClick={() => onAction('notify', id)}>Mark notified</button>
          <button id={`${id}-edit`} disabled={busy} onClick={() => onEdit(parcel)}>Edit</button>
          {panelButton('delete', 'Delete')}
        </div>}
        {staff && ready && <div className="button-row parcel-actions">
          {panelButton('collect', 'Verify pickup')}
          {status === 'unclaimed' && panelButton('return', 'Return to sender')}
        </div>}
        {activePanel && <ActionPanel id={id} action={activePanel} busy={busy} error={actionError}
          onClose={() => onPanel(id, activePanel)} onAction={onAction} />}
        {!staff && status === 'arrived' && <p className="parcel-note">Staff will mark your parcel when it is ready for pickup.</p>}
        {!staff && ready && <div className="collection-slip">
          <div className="slip-code">
            <p>Pickup code</p>
            <strong className="mono">{parcel.code}</strong>
          </div>
          <div className="slip-instructions">
            <p>{status === 'unclaimed' ? 'Overdue. Collect it before it is returned.' : 'Show this code at the mailroom desk.'}</p>
            {pickupToday && <p className="pickup-planned">You plan to collect today.</p>}
            <button disabled={busy} onClick={() => onAction('pickup-plan', id, { planned: !pickupToday })}>
              {pickupToday ? 'Cancel pickup plan' : 'I’ll collect today'}
            </button>
          </div>
        </div>}
      </article>
    </li>
  );
}
