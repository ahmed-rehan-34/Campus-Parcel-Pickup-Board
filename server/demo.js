import { hashPassword } from './auth.js';
import { prepareDatabase } from './database.js';
import { day, event, insertParcel } from './parcels.js';

const students = [
  ['2024-001', 'Ayesha Khan', 'student1'],
  ['2024-002', 'Hamza Ali', 'student2'],
  ['2024-003', 'Sara Ahmed', 'student3'],
  ['2024-004', 'Bilal Hassan'],
  ['2024-005', 'Zainab Malik'],
  ['2024-006', 'Omar Farooq'],
  ['2024-008', 'Noor Fatima'],
  ['2024-099', 'Demo Student'],
];

const samples = [
  ['2024-001', 'TCS', 'TCS104826', 'Small envelope.', 'arrived', 0.1],
  ['2024-002', 'Leopards', 'LP304812', '', 'notified', 1, 0.9],
  ['2024-003', 'M&P', 'MP208193', 'Handle with care.', 'unclaimed', 8, 7.9],
  ['2024-004', 'Pakistan Post', 'PP510274', '', 'collected', 3, 2.9, 2],
  ['2024-005', 'TCS', 'TCS760392', 'Returned after no collection.', 'returned', 12, 11.9, 3],
  ['2024-006', 'M&P', 'MP610283', 'Book parcel.', 'arrived', 0.2],
  ['2024-001', 'Leopards', 'LP904183', 'Second delivery.', 'notified', 2, 1.9],
  ['2024-008', 'Pakistan Post', 'PP840217', '', 'unclaimed', 9, 8.9],
];

export async function seedDemo(db, staffPassword, studentPassword) {
  for (const password of [staffPassword, studentPassword]) {
    if (!password || password.length < 10 || Buffer.byteLength(password) > 256) {
      throw new Error('Set both demo passwords in .env. Use at least 10 characters and at most 256 bytes.');
    }
  }
  await prepareDatabase(db);
  const users = db.collection('users');
  await users.updateOne({ username: 'staff' }, {
    $setOnInsert: { displayName: 'Mailroom staff', role: 'staff', passwordHash: await hashPassword(staffPassword) },
  }, { upsert: true });
  const staff = await users.findOne({ username: 'staff', role: 'staff' });
  if (!staff) throw new Error('The username staff is already assigned to a student.');

  for (const [studentId, displayName, username = studentId] of students) {
    await users.updateOne({ username }, { $setOnInsert: {
      studentId, displayName, role: 'student', passwordHash: await hashPassword(studentPassword),
    } }, { upsert: true });
  }

  const records = db.collection('parcels');
  const now = Date.now();
  for (const [studentId, courier, tracking, note, status, age, notifiedAge, finalAge] of samples) {
    if (await records.findOne({ $or: [{ seedKey: tracking }, { tracking, active: true }] })) continue;
    const recipient = students.find(([id]) => id === studentId)[1];
    const arrivedAt = new Date(now - age * day);
    const values = { seedKey: tracking, studentId, recipient, courier, tracking, note, status, arrivedAt,
      createdBy: staff._id, events: [event('Parcel logged.', staff._id, arrivedAt)] };
    if (notifiedAge) {
      values.notifiedAt = new Date(now - notifiedAge * day);
      values.events.push(event('Recipient marked as notified.', staff._id, values.notifiedAt));
    }
    if (['unclaimed', 'returned'].includes(status)) {
      values.events.push(event('Parcel flagged as unclaimed.', null, new Date(+arrivedAt + 7 * day)));
    }
    if (status === 'collected') {
      values.collectedAt = new Date(now - finalAge * day);
      values.events.push(event('Pickup code verified. Parcel collected.', staff._id, values.collectedAt));
    }
    if (status === 'returned') {
      values.returnedAt = new Date(now - finalAge * day);
      values.events.push(event('Parcel returned to sender.', staff._id, values.returnedAt));
    }
    try {
      await insertParcel(db, values);
    } catch (error) {
      if (error.code !== 11000 || (!error.keyPattern?.seedKey && !error.keyPattern?.tracking)) throw error;
    }
  }
}
