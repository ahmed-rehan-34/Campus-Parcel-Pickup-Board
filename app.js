import { fileURLToPath } from 'node:url';
import express from 'express';
import { auth } from './server/auth.js';
import { getDatabase } from './server/database.js';
import { HttpError, sendError } from './server/http.js';
import { parcels, staff } from './server/parcels.js';

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));

export function createApp(getDb) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.VERCEL === '1') app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const reads = ['GET', 'HEAD', 'OPTIONS'];
    if (!reads.includes(req.method) && req.get('X-Parcel-Request') !== '1') {
      throw new HttpError(403, 'This request needs the application request header.');
    }
    next();
  }, express.json({ limit: '8kb' }), async (req, res, next) => {
    if (Array.isArray(req.body)) throw new HttpError(400, 'Send a valid JSON object.');
    res.locals.db = await getDb();
    next();
  });

  app.use('/api/auth', auth);
  app.use('/api/parcels', parcels);
  app.use('/api/staff', staff);
  app.use('/api', (req, res) => res.status(404).json({ message: 'This API route could not be found.' }));
  app.use(express.static(publicDirectory));
  app.get('/', (req, res) => {
    res.sendFile('index.html', { root: publicDirectory }, (error) => {
      if (error) res.status(503).send('The web client needs a build. Run npm run build.');
    });
  });
  app.use(sendError);
  return app;
}

export default createApp(getDatabase);
