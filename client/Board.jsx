import { useEffect, useState } from 'react';
import { request } from './api.js';
import { ParcelCard, ParcelTime, statusLabels } from './ParcelCard.jsx';
import { ParcelForm } from './ParcelForm.jsx';

function savedStatus(role) {
  try {
    const value = localStorage.getItem(`parcel-filter-${role}`);
    if (Object.hasOwn(statusLabels, value)) return value;
  } catch { /* The status preference is optional. */ }
  return 'all';
}

function Activity({ events, error, refresh }) {
  return (
    <section className="panel activity" aria-labelledby="activity-heading">
      <h3 id="activity-heading">Recent activity</h3>
      {error && <div className="message error" role="alert"><p>{error}</p><button onClick={refresh}>Try again</button></div>}
      {events === null && !error && <p role="status">Loading activity…</p>}
      {events?.length === 0 && <p className="muted">No activity yet.</p>}
      {Boolean(events?.length) && <ol className="activity-list" aria-label="Latest parcel activity" tabIndex={0}>
        {events.map((event, index) => <li key={`${event.parcelId}-${event.timestamp}-${index}`}>
          <ParcelTime value={event.timestamp} /> <span className="parcel-id">{event.parcelId}</span> <span>{event.description}</span>
        </li>)}
      </ol>}
    </section>
  );
}

export function Board({ user, onExpired, signOutError }) {
  const staff = user.role === 'staff';
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(() => savedStatus(user.role));
  const [pickup, setPickup] = useState('all');
  const [refreshCount, setRefreshCount] = useState(0);
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [students, setStudents] = useState(null);
  const [studentsError, setStudentsError] = useState('');
  const [activity, setActivity] = useState(null);
  const [activityError, setActivityError] = useState('');
  const [editing, setEditing] = useState(null);
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    const timeout = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, status, pickup });
        const data = await request(`/parcels?${params}`, { signal: controller.signal });
        if (!controller.signal.aborted) setBoard(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401) onExpired();
        else setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [query, status, pickup, refreshCount, onExpired]);

  useEffect(() => {
    if (!staff) return;
    const controller = new AbortController();
    setStudentsError('');
    request('/staff/students', { signal: controller.signal }).then(({ students }) => setStudents(students)).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) onExpired();
      else setStudentsError(error.message);
    });
    return () => controller.abort();
  }, [staff, refreshCount, onExpired]);

  useEffect(() => {
    if (!staff) return;
    const controller = new AbortController();
    setActivityError('');
    request('/staff/activity', { signal: controller.signal }).then(({ events }) => setActivity(events)).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) onExpired();
      else setActivityError(error.message);
    });
    return () => controller.abort();
  }, [staff, refreshCount, onExpired]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden && !busy) setRefreshCount((current) => current + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, [busy]);

  function refresh() {
    setRefreshCount((count) => count + 1);
  }

  function changeStatus(value) {
    setStatus(value);
    try { localStorage.setItem(`parcel-filter-${user.role}`, value); } catch { /* The preference is optional. */ }
  }

  async function change(path, method, body, message) {
    setBusy(true);
    setNotice(null);
    try {
      const result = await request(path, { method, body });
      setNotice({ text: result.message || message });
      refresh();
    } catch (error) {
      if (error.status === 401) onExpired();
      else if (error.status === 409 && !Object.keys(error.fields).length) refresh();
      throw error;
    } finally {
      setBusy(false);
    }
  }

  async function saveParcel(fields) {
    const path = editing ? `/parcels/${editing.id}` : '/parcels';
    await change(path, editing ? 'PATCH' : 'POST', fields);
    setEditing(null);
  }

  function changePanel(id, action) {
    setActionError('');
    if (panel?.id === id && panel.action === action) {
      setPanel(null);
      document.getElementById(`${id}-${action}`)?.focus();
    } else setPanel({ id, action });
  }

  async function act(action, id, body) {
    setActionError('');
    const path = action === 'delete' ? `/parcels/${id}` : `/parcels/${id}/${action}`;
    const method = { delete: 'DELETE', 'pickup-plan': 'PUT' }[action] || 'POST';
    try {
      await change(path, method, body, `${id} deleted.`);
      setPanel(null);
      if (editing?.id === id) setEditing(null);
      if (action === 'delete') document.getElementById('register-heading')?.focus();
      else document.getElementById(`${id}-title`)?.focus();
    } catch (error) {
      if (panel?.id === id && panel.action === action && error.status !== 409) setActionError(error.message);
      else setNotice({ text: error.message, error: true });
    }
  }

  const filtered = Boolean(query.trim()) || status !== 'all' || pickup !== 'all';
  const rows = board?.parcels || [];
  const emptyMessage = filtered ? 'No parcels match these filters.' : staff ? 'No parcels have been logged yet.' : 'You have no parcels yet.';
  return (
    <main id="main" className={`shell workspace${staff ? '' : ' student-workspace'}`} tabIndex={-1}>
      <div className="workspace-heading">
        <div>
          <h2>{staff ? 'Mailroom register' : 'Your deliveries'}</h2>
          <p className="muted">{staff ? 'Log arrivals and confirm collections.' : 'Check parcel status and get your pickup code.'}</p>
        </div>
        <button className="refresh-button" disabled={busy || loading} onClick={refresh}>{loading ? 'Refreshing…' : 'Refresh'}</button>
      </div>
      {signOutError && <p className="message error" role="alert">{signOutError}</p>}
      {notice && <p className={`message ${notice.error ? 'error' : 'success'}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
      <div className={staff ? 'staff-layout' : undefined}>
        {staff && <aside aria-label="Log or edit arrivals">
          {students && <ParcelForm key={editing?.id || 'new'} students={students} parcel={editing} busy={busy}
            onSave={saveParcel} onCancel={() => { document.getElementById(`${editing.id}-edit`)?.focus(); setEditing(null); }} />}
          {!students && !studentsError && <p className="panel" role="status">Loading student accounts…</p>}
          {studentsError && <p className="message error" role="alert">Student accounts could not be loaded. {studentsError}</p>}
        </aside>}
        <section className="panel register" aria-labelledby="register-heading">
          <div className="register-heading">
            <h3 id="register-heading" tabIndex={-1}>{staff ? 'Parcels' : 'Delivery list'}</h3>
            {staff && board && <button type="button" className="pickup-filter" aria-pressed={pickup === 'today'}
              onClick={() => setPickup(pickup === 'today' ? 'all' : 'today')}>Pickup today <strong>{board.expectingPickup}</strong></button>}
          </div>
          <div className="filters">
            <div>
              <label htmlFor="search">Search parcels</label>
              <input id="search" type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={staff ? 'Name, student ID or tracking' : 'Name or tracking number'} />
            </div>
            <div>
              <label htmlFor="status">Status</label>
              <select id="status" value={status} onChange={(event) => changeStatus(event.target.value)}>
                <option value="all">All statuses</option>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <button className="clear" disabled={!filtered} onClick={() => {
              setQuery(''); changeStatus('all'); setPickup('all'); document.getElementById('search').focus();
            }}>Clear filters</button>
          </div>
          <p className="result-count" role="status">{loading ? 'Loading parcels…' : board ? `${rows.length} ${rows.length === 1 ? 'parcel' : 'parcels'}` : ''}</p>
          {loadError && <div className="message error" role="alert">
            <p>{loadError}</p><button onClick={refresh}>Try again</button>
          </div>}
          {!loading && !loadError && rows.length === 0 && <p className="empty">{emptyMessage}</p>}
          <ul className="parcel-list" aria-busy={loading}>
            {rows.map((parcel) => <ParcelCard key={parcel.id} parcel={parcel} staff={staff} busy={busy}
              onEdit={(row) => { setPanel(null); setNotice(null); setEditing(row); }}
              panel={panel} onPanel={changePanel} actionError={actionError} onAction={act} />)}
          </ul>
        </section>
      </div>
      {staff && <Activity events={activity} error={activityError} refresh={refresh} />}
    </main>
  );
}
