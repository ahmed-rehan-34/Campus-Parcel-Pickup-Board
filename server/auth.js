import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import { HttpError } from './http.js';

const deriveKey = promisify(scrypt);
const sessionLength = 8 * 60 * 60 * 1000;
const cookieName = 'parcel_session';
const fakeHash = '00'.repeat(16) + ':' + '00'.repeat(64);

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

async function checkPassword(password, hash) {
  const [salt, key] = hash.split(':');
  const supplied = await deriveKey(password, salt, 64);
  return timingSafeEqual(supplied, Buffer.from(key, 'hex'));
}

// Reserve one attempt atomically. MongoDB's TTL index removes expired entries.
export async function countAttempt(db, key) {
  const now = new Date();
  const collection = db.collection('attempts');
  const update = [{ $set: {
    count: { $cond: [{ $gt: ['$expiresAt', now] }, { $add: ['$count', 1] }, 1] },
    expiresAt: { $cond: [{ $gt: ['$expiresAt', now] }, '$expiresAt', new Date(+now + 60000)] },
  } }];
  try {
    const attempt = await collection.findOneAndUpdate({ _id: key }, update, { upsert: true, returnDocument: 'after' });
    return attempt.count;
  } catch (error) {
    if (error.code !== 11000) throw error;
    return countAttempt(db, key);
  }
}

function cookieOptions(req) {
  return { httpOnly: true, sameSite: 'strict', secure: req.secure || process.env.VERCEL === '1', path: '/' };
}

function sessionId(req) {
  const cookies = (req.get('cookie') || '').split(';');
  const value = cookies.find((item) => item.trim().startsWith(`${cookieName}=`))?.trim().slice(cookieName.length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? digest(value) : null;
}

function publicUser({ username, displayName, role, studentId }) {
  return { username, displayName, role, studentId };
}

export async function requireUser(req, res, next) {
  const db = res.locals.db;
  const id = sessionId(req);
  const session = id && await db.collection('sessions').findOne({ _id: id, expiresAt: { $gt: new Date() } });
  const user = session && await db.collection('users').findOne({ _id: session.userId });
  if (!user) throw new HttpError(401, 'Sign in to continue.');
  res.locals.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (res.locals.user.role !== role) throw new HttpError(403, 'Your account cannot perform this action.');
    next();
  };
}

export const auth = Router();

auth.post('/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || !/^[a-z0-9-]{1,40}$/i.test(username.trim()) ||
      typeof password !== 'string' || !password || Buffer.byteLength(password) > 256) {
    throw new HttpError(422, 'Enter a valid username and password.');
  }

  const db = res.locals.db;
  const userName = username.trim().toLowerCase();
  const key = `login:${digest(`${req.ip}:${userName}`)}`;
  const ipKey = `login-ip:${digest(req.ip)}`;
  const limit = 'Too many sign-in attempts. Wait one minute and try again.';
  const [count, ipCount] = await Promise.all([countAttempt(db, key), countAttempt(db, ipKey)]);
  if (count > 5 || ipCount > 30) throw new HttpError(429, limit);

  const user = await db.collection('users').findOne({ username: userName });
  const matches = await checkPassword(password, user?.passwordHash ?? fakeHash);
  if (!user || !matches) {
    if (count === 5 || ipCount === 30) throw new HttpError(429, limit);
    throw new HttpError(401, 'The username or password is incorrect.');
  }

  const sessions = db.collection('sessions');
  const oldId = sessionId(req);
  if (oldId) await sessions.deleteOne({ _id: oldId });
  await db.collection('attempts').deleteOne({ _id: key });
  const token = randomBytes(32).toString('hex');
  await sessions.insertOne({ _id: digest(token), userId: user._id, expiresAt: new Date(Date.now() + sessionLength) });
  res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: sessionLength });
  res.json({ user: publicUser(user) });
});

auth.get('/me', requireUser, (req, res) => res.json({ user: publicUser(res.locals.user) }));

auth.post('/logout', async (req, res) => {
  const id = sessionId(req);
  if (id) await res.locals.db.collection('sessions').deleteOne({ _id: id });
  res.clearCookie(cookieName, cookieOptions(req)).sendStatus(204);
});
