const { Pool } = require('pg');

let pool;

function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

async function runMigrations() {
  const client = await getPool().connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS ical_feeds (
        id UUID PRIMARY KEY,
        url TEXT NOT NULL,
        name TEXT NOT NULL,
        last_synced TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS events (
        id UUID PRIMARY KEY,
        type VARCHAR(10) NOT NULL CHECK (type IN ('direct', 'airbnb', 'block')),
        title TEXT,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        external_id TEXT,
        feed_id UUID REFERENCES ical_feeds(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE UNIQUE INDEX IF NOT EXISTS events_external_id_idx
        ON events (external_id) WHERE external_id IS NOT NULL;
    `);
    console.log('Migrations complete');
  } finally {
    client.release();
  }
}

module.exports = { getPool, runMigrations };
