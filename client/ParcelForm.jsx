import { useEffect, useRef, useState } from 'react';

export function ParcelForm({ students, parcel, busy, onSave, onCancel }) {
  const [recipient, setRecipient] = useState(parcel?.recipient || '');
  const [studentId, setStudentId] = useState(parcel?.studentId || '');
  const [error, setError] = useState(null);
  const formRef = useRef(null);
  const title = parcel ? `Edit ${parcel.id}` : 'Log a parcel';

  useEffect(() => {
    if (parcel) formRef.current.elements.studentId.focus();
  }, [parcel]);

  function selectStudent(id) {
    const previous = students.find((student) => student.studentId === studentId);
    const next = students.find((student) => student.studentId === id);
    if (!recipient || recipient === previous?.displayName) setRecipient(next?.displayName || '');
    setStudentId(id);
  }

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setError(null);
    try {
      await onSave(fields);
      if (!parcel) {
        setRecipient('');
        setStudentId('');
        form.reset();
        form.elements.studentId.focus();
      }
    } catch (failure) {
      setError(failure);
      const first = Object.keys(failure.fields || {})[0];
      if (first) form.elements.namedItem(first)?.focus();
    }
  }

  function fieldProps(name) {
    const invalid = Boolean(error?.fields?.[name]);
    return { id: name, name, 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? `${name}-error` : undefined };
  }

  function fieldError(name) {
    return error?.fields?.[name] && <small className="field-error" id={`${name}-error`}>{error.fields[name]}</small>;
  }

  return (
    <section className="panel arrival-panel" aria-labelledby="arrival-heading">
      <h3 id="arrival-heading">{title}</h3>
      <form className="stack" ref={formRef} onSubmit={save} onChange={(event) => {
        if (error?.fields?.[event.target.name]) {
          const fields = { ...error.fields };
          delete fields[event.target.name];
          setError({ message: error.message, fields });
        }
      }}>
        <label htmlFor="studentId">Student ID</label>
        <select {...fieldProps('studentId')} value={studentId} onChange={(event) => selectStudent(event.target.value)} required>
          <option value="">Choose a student</option>
          {students.map((student) => <option key={student.studentId} value={student.studentId}>
            {student.studentId} · {student.displayName}
          </option>)}
        </select>
        {fieldError('studentId')}
        <label htmlFor="recipient">Recipient name</label>
        <input {...fieldProps('recipient')} value={recipient} onChange={(event) => setRecipient(event.target.value)} maxLength={80} required />
        {fieldError('recipient')}
        <label htmlFor="courier">Courier</label>
        <input {...fieldProps('courier')} defaultValue={parcel?.courier} maxLength={60} required />
        {fieldError('courier')}
        <label htmlFor="tracking">Tracking number</label>
        <input {...fieldProps('tracking')} defaultValue={parcel?.tracking} minLength={3} maxLength={40} pattern="[A-Za-z0-9\-]{3,40}" required />
        {fieldError('tracking')}
        <label htmlFor="note">Staff note <span className="muted">(optional)</span></label>
        <textarea {...fieldProps('note')} defaultValue={parcel?.note} rows={2} maxLength={200} />
        {fieldError('note')}
        {error && <p className="message error" role="alert">{error.message}</p>}
        <div className="button-row">
          <button className="primary" disabled={busy || !students.length}>{busy ? 'Saving…' : parcel ? 'Save changes' : 'Log parcel'}</button>
          {parcel && <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}
