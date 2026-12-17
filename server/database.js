import { MongoClient } from 'mongodb';

export const statuses = ['arrived', 'notified', 'unclaimed', 'collected', 'returned'];
export const collectible = ['notified', 'unclaimed'];

let connection;

export function getDatabase() {
  if (!connection) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('Set MONGODB_URI in .env before starting the server.');
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    connection = client.connect()
      .then(() => client.db(process.env.MONGODB_DB || 'campus_parcels'))
      .catch(async (error) => {
        connection = undefined;
        await client.close();
        throw error;
      });
  }
  return connection;
}

const date = { bsonType: 'date' };
const objectId = { bsonType: 'objectId' };
const studentId = { bsonType: 'string', pattern: '^[0-9]{4}-[0-9]{3}$' };
const validators = {
  users: {
    required: ['username', 'displayName', 'role', 'passwordHash'],
    properties: {
      username: { bsonType: 'string', minLength: 1, maxLength: 40 },
      displayName: { bsonType: 'string', minLength: 1, maxLength: 80 },
      role: { enum: ['staff', 'student'] },
      passwordHash: { bsonType: 'string' },
      studentId,
    },
    oneOf: [{ properties: { role: { enum: ['staff'] } } },
      { required: ['studentId'], properties: { role: { enum: ['student'] } } }],
  },
  parcels: {
    required: ['recipient', 'studentId', 'courier', 'tracking', 'note', 'code', 'status',
      'active', 'arrivedAt', 'createdBy', 'events'],
    properties: {
      recipient: { bsonType: 'string', minLength: 1, maxLength: 80 },
      studentId,
      courier: { bsonType: 'string', minLength: 1, maxLength: 60 },
      tracking: { bsonType: 'string', pattern: '^[A-Z0-9-]{3,40}$' },
      note: { bsonType: 'string', maxLength: 200 },
      code: { bsonType: 'string', pattern: '^[A-Z0-9]{6}$' },
      status: { enum: statuses },
      active: { bsonType: 'bool' },
      arrivedAt: date,
      notifiedAt: date,
      collectedAt: date,
      returnedAt: date,
      deletedAt: date,
      pickupDay: { bsonType: 'string', pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' },
      createdBy: objectId,
      events: {
        bsonType: 'array',
        items: {
          bsonType: 'object',
          required: ['description', 'timestamp', 'actorId'],
          properties: {
            description: { bsonType: 'string' }, timestamp: date,
            actorId: { bsonType: ['objectId', 'null'] },
          },
        },
      },
    },
  },
  sessions: {
    required: ['userId', 'expiresAt'],
    properties: { userId: objectId, expiresAt: date },
  },
  attempts: {
    required: ['count', 'expiresAt'],
    properties: { count: { bsonType: 'int', minimum: 1 }, expiresAt: date },
  },
};

export async function prepareDatabase(db) {
  for (const [name, schema] of Object.entries(validators)) {
    try {
      await db.createCollection(name, { validator: { $jsonSchema: { bsonType: 'object', ...schema } } });
    } catch (error) {
      if (error.code !== 48) throw error; // Another seed may have already created it.
    }
  }

  await db.collection('users').createIndex({ username: 1 }, { unique: true });
  await db.collection('users').createIndex({ studentId: 1 }, { unique: true, sparse: true });
  const parcels = db.collection('parcels');
  await parcels.createIndex({ tracking: 1 }, { unique: true, partialFilterExpression: { active: true } });
  await parcels.createIndex({ code: 1 }, { unique: true });
  await parcels.createIndex({ seedKey: 1 }, { unique: true, sparse: true });
  await parcels.createIndex({ studentId: 1, active: 1, arrivedAt: -1 });
  await parcels.createIndex({ active: 1, status: 1, arrivedAt: -1 });
  await db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection('attempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}
