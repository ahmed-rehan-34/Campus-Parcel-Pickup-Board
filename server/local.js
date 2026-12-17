import app from '../index.js';
import { getDatabase } from './database.js';

const port = Number(process.env.PORT || 3000);

try {
  const db = await getDatabase();
  await db.command({ ping: 1 });
  app.listen(port, '127.0.0.1', () => console.log(`Parcel board API listening at http://127.0.0.1:${port}`));
} catch (error) {
  console.error('Could not connect to MongoDB. Check MONGODB_URI, the database user and the Atlas IP access list.');
  console.error(error.name, error.code ?? '');
  process.exit(1);
}
