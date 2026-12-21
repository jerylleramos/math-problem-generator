import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('Missing DATABASE_URL environment variable');
}

// HTTP driver: one request per query, no connection pool to manage on serverless.
export const sql = neon(databaseUrl);
