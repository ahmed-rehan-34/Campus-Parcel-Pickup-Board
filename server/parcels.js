import { randomInt } from 'node:crypto';
import { Router } from 'express';
import { collectible, statuses } from './database.js';
import { countAttempt, requireRole, requireUser } from './auth.js';
import { HttpError } from './http.js';

export const day = 86400000;
const campusDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
});
const changed = 'This action is no longer available. Refresh the register and try again.';
const staffOnly = requireRole('staff');
const studentOnly = requireRole('student');

export function event(description, actorId = null, timestamp = new Date()) {
  return { description, actorId, timestamp };
}

export async function insertParcel(db, values) {
  const counter = await db.collection('counters').findOneAndUpdate(
    { _id: 'parcels' }, { $inc: { number: 1 } }, { upsert: true, returnDocument: 'after' },
  );
  const id = 'P-' + String(counter.number).padStart(3, '0');
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const parcels = db.collection('parcels');
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
    try {
      await parcels.insertOne({ _id: id, active: true, code, ...values });
      return id;
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.code) throw error;
    }
  }
  throw new Error('Could not generate a pickup code.');
}

async function markOverdue(parcels, now = new Date()) {
  await parcels.updateMany(
    { active: true, status: { $in: ['arrived', 'notified'] }, arrivedAt: { $lte: new Date(+now - 7 * day) } },
    { $set: { status: 'unclaimed' }, $push: { events: event('Parcel flagged as unclaimed.', null, now) } },
  );
}

async function parcelFields(db, body = {}) {
  const values = {};
  const fields = {};
  const limits = { recipient: 80, studentId: 8, courier: 60, tracking: 40, note: 200 };
  for (const [name, limit] of Object.entries(limits)) {
    const value = body[name] === undefined && name === 'note' ? '' : body[name];
    if (typeof value !== 'string') {
      fields[name] = 'Enter a text value.';
      continue;
    }
    values[name] = value.trim();
    if (name !== 'note' && !values[name]) fields[name] = 'This field is required.';
    else if (Array.from(values[name]).length > limit) fields[name] = `Use at most ${limit} characters.`;
  }
  if (!fields.studentId) {
    if (!/^[0-9]{4}-[0-9]{3}$/.test(values.studentId)) fields.studentId = 'Use a full student ID, such as 2024-001.';
    else if (!await db.collection('users').findOne({ role: 'student', studentId: values.studentId })) {
      fields.studentId = 'Choose a student ID with an account.';
    }
  }
  if (!fields.tracking && !/^[a-z0-9-]{3,40}$/i.test(values.tracking)) {
    fields.tracking = 'Use 3–40 letters, digits or hyphens.';
  }
  if (Object.keys(fields).length) throw new HttpError(422, 'Check the highlighted fields.', fields);
  values.tracking = values.tracking.toUpperCase();
  return values;
}

function presentParcel(row, staff, today) {
  const { _id: id, recipient, studentId, courier, tracking, status, arrivedAt, notifiedAt, collectedAt, returnedAt } = row;
  const parcel = { id, recipient, studentId, courier, tracking, status, arrivedAt, notifiedAt, collectedAt, returnedAt };
  parcel.pickupToday = row.pickupDay === today && collectible.includes(status);
  if (staff) parcel.note = row.note;
  else if (collectible.includes(status)) parcel.code = row.code;
  return parcel;
}

function duplicateTracking(error) {
  if (error.code === 11000 && error.keyPattern?.tracking) {
    throw new HttpError(409, 'This tracking number is already logged.', { tracking: 'Use a unique tracking number.' });
  }
  throw error;
}

export const parcels = Router();
parcels.use(requireUser);
parcels.use((req, res, next) => {
  res.locals.parcels = res.locals.db.collection('parcels');
  next();
});

parcels.get('/', async (req, res) => {
  const { q = '', status = 'all', pickup = 'all' } = req.query;
  const { user, parcels: records } = res.locals;
  const staff = user.role === 'staff';
  if (typeof q !== 'string' || q.length > 100) throw new HttpError(422, 'Use a shorter search value.');
  if (!['all', ...statuses].includes(status)) throw new HttpError(422, 'Choose a valid status.');
  if (pickup !== 'all' && (pickup !== 'today' || !staff)) throw new HttpError(422, 'Choose a valid pickup filter.');

  await markOverdue(records);
  const today = campusDate.format(new Date());
  const filter = { active: true };
  if (!staff) filter.studentId = user.studentId;
  if (status !== 'all') filter.status = status;
  if (pickup === 'today') {
    filter.pickupDay = today;
    if (status === 'all') filter.status = { $in: collectible };
  }
  if (q.trim()) {
    const search = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ recipient: search }, { studentId: search }, { tracking: search }];
  }

  const [rows, expectingPickup] = await Promise.all([
    records.find(filter, { projection: { events: 0 } }).sort({ arrivedAt: -1, _id: -1 }).toArray(),
    staff ? records.countDocuments({ active: true, pickupDay: today, status: { $in: collectible } }) : undefined,
  ]);
  res.json({ parcels: rows.map((row) => presentParcel(row, staff, today)), expectingPickup });
});

parcels.post('/', staffOnly, async (req, res) => {
  const { db, user } = res.locals;
  const values = await parcelFields(db, req.body);
  const now = new Date();
  try {
    const id = await insertParcel(db, {
      ...values, status: 'arrived', arrivedAt: now, createdBy: user._id,
      events: [event('Parcel logged.', user._id, now)],
    });
    res.location(`/api/parcels/${id}`).status(201).json({ id, message: `${id} logged.` });
  } catch (error) {
    duplicateTracking(error);
  }
});

parcels.use('/:id', (req, res, next) => {
  if (!/^P-[0-9]{3,}$/.test(req.params.id)) throw new HttpError(422, 'Use a valid parcel ID.');
  next();
});

async function findParcel(req, res, own = false) {
  const { parcels: records, user } = res.locals;
  await markOverdue(records);
  const filter = { _id: req.params.id, active: true };
  if (own) filter.studentId = user.studentId;
  const parcel = await records.findOne(filter, { projection: { events: 0 } });
  if (!parcel) throw new HttpError(404, 'This parcel could not be found.');
  return parcel;
}

parcels.get('/:id', async (req, res) => {
  const staff = res.locals.user.role === 'staff';
  const parcel = await findParcel(req, res, !staff);
  res.json({ parcel: presentParcel(parcel, staff, campusDate.format(new Date())) });
});

function requireStatus(parcel, allowed) {
  if (!allowed.includes(parcel.status)) throw new HttpError(409, changed);
}

async function updateParcel(res, parcel, values, description, unset = {}, extraFilter = {}) {
  const { parcels: records, user } = res.locals;
  const update = { $set: values, $push: { events: event(description, user._id) } };
  if (Object.keys(unset).length) update.$unset = unset;
  const result = await records.updateOne(
    { _id: parcel._id, active: true, status: parcel.status, ...extraFilter }, update,
  );
  return result.matchedCount === 1;
}

parcels.patch('/:id', staffOnly, async (req, res) => {
  const parcel = await findParcel(req, res);
  requireStatus(parcel, ['arrived']);
  const values = await parcelFields(res.locals.db, req.body);
  const message = `${parcel._id} updated.`;
  try {
    if (!await updateParcel(res, parcel, values, 'Parcel details updated.')) throw new HttpError(409, changed);
    res.json({ message });
  } catch (error) {
    duplicateTracking(error);
  }
});

parcels.delete('/:id', staffOnly, async (req, res) => {
  const parcel = await findParcel(req, res);
  requireStatus(parcel, ['arrived']);
  if (!await updateParcel(res, parcel, { active: false, deletedAt: new Date() }, 'Mistaken arrival deleted.')) {
    throw new HttpError(409, changed);
  }
  res.sendStatus(204);
});

parcels.post('/:id/notify', staffOnly, async (req, res) => {
  const parcel = await findParcel(req, res);
  requireStatus(parcel, ['arrived']);
  const message = 'Recipient marked as notified.';
  if (!await updateParcel(res, parcel, { status: 'notified', notifiedAt: new Date() }, message)) {
    throw new HttpError(409, changed);
  }
  res.json({ message });
});

parcels.post('/:id/collect', staffOnly, async (req, res) => {
  const parcel = await findParcel(req, res);
  requireStatus(parcel, collectible);
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{6}$/.test(code)) throw new HttpError(422, 'Enter the six-character pickup code.');

  const key = `pickup:${parcel._id}`;
  const limit = 'Too many incorrect codes. Wait one minute and try again.';
  const count = await countAttempt(res.locals.db, key);
  if (count > 5) throw new HttpError(429, limit);
  if (code !== parcel.code) {
    if (!await updateParcel(res, parcel, {}, 'Pickup code check failed.')) throw new HttpError(409, changed);
    if (count === 5) throw new HttpError(429, limit);
    throw new HttpError(422, 'Incorrect code. Check the code and try again.');
  }
  const message = 'Pickup code verified. Parcel collected.';
  if (!await updateParcel(res, parcel, { status: 'collected', collectedAt: new Date() }, message, { pickupDay: '' })) {
    throw new HttpError(409, changed);
  }
  res.json({ message });
});

parcels.post('/:id/return', staffOnly, async (req, res) => {
  const parcel = await findParcel(req, res);
  requireStatus(parcel, ['unclaimed']);
  const message = 'Parcel returned to sender.';
  if (!await updateParcel(res, parcel, { status: 'returned', returnedAt: new Date() }, message, { pickupDay: '' })) {
    throw new HttpError(409, changed);
  }
  res.json({ message });
});

parcels.put('/:id/pickup-plan', studentOnly, async (req, res) => {
  const parcel = await findParcel(req, res, true);
  requireStatus(parcel, collectible);
  if (typeof req.body?.planned !== 'boolean') throw new HttpError(422, 'Set planned to true or false.');
  const today = campusDate.format(new Date());
  const planned = req.body.planned;
  const message = planned ? 'The mailroom can see that you plan to collect today.' : 'Your pickup plan was cancelled.';
  if ((parcel.pickupDay === today) !== planned) {
    const values = planned ? { pickupDay: today } : {};
    const unset = planned ? {} : { pickupDay: '' };
    const filter = { studentId: res.locals.user.studentId, pickupDay: planned ? { $ne: today } : today };
    const description = planned ? 'Student plans to collect today.' : 'Student cancelled today’s pickup plan.';
    if (!await updateParcel(res, parcel, values, description, unset, filter)) throw new HttpError(409, changed);
  }
  res.json({ message });
});

export const staff = Router();
staff.use(requireUser, staffOnly);

staff.get('/students', async (req, res) => {
  const students = await res.locals.db.collection('users').find({ role: 'student' }, {
    projection: { _id: 0, studentId: 1, displayName: 1 },
  }).sort({ studentId: 1 }).toArray();
  res.json({ students });
});

staff.get('/activity', async (req, res) => {
  const events = await res.locals.db.collection('parcels').aggregate([
    { $unwind: '$events' },
    { $sort: { 'events.timestamp': -1, _id: -1 } },
    { $limit: 100 },
    { $project: { _id: 0, parcelId: '$_id', timestamp: '$events.timestamp', description: '$events.description' } },
  ]).toArray();
  res.json({ events });
});
