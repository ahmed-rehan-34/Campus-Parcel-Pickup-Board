import { MongoClient } from 'mongodb';
import { seedDemo } from './demo.js';

const { MONGODB_URI, MONGODB_DB = 'campus_parcels', DEMO_STAFF_PASSWORD, DEMO_STUDENT_PASSWORD } = process.env;

if (!MONGODB_URI || !DEMO_STAFF_PASSWORD || !DEMO_STUDENT_PASSWORD) {
  console.error('Set MONGODB_URI, DEMO_STAFF_PASSWORD and DEMO_STUDENT_PASSWORD in .env before seeding.');
  process.exitCode = 1;
} else {
  let client;
  try {
    client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await seedDemo(client.db(MONGODB_DB), DEMO_STAFF_PASSWORD, DEMO_STUDENT_PASSWORD);
    console.log('Demo accounts and parcels are ready. Existing records were kept.');
  } catch (error) {
    console.error('Could not seed the database. Check the Atlas connection, write permissions and demo password settings.');
    console.error(error.name, error.code ?? '');
    process.exitCode = 1;
  } finally {
    await client?.close();
  }
}
