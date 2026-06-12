const { getPool } = require('./Database');
const ICalFeed = require('../../domain/entities/ICalFeed');

class PostgresICalFeedRepository {
  _map(row) {
    return new ICalFeed({
      id: row.id,
      url: row.url,
      name: row.name,
      lastSynced: row.last_synced,
      createdAt: row.created_at,
    });
  }

  async findAll() {
    const res = await getPool().query('SELECT * FROM ical_feeds ORDER BY created_at');
    return res.rows.map(r => this._map(r));
  }

  async findById(id) {
    const res = await getPool().query('SELECT * FROM ical_feeds WHERE id = $1', [id]);
    return res.rows[0] ? this._map(res.rows[0]) : null;
  }

  async create(feed) {
    const res = await getPool().query(
      'INSERT INTO ical_feeds (id, url, name) VALUES ($1, $2, $3) RETURNING *',
      [feed.id, feed.url, feed.name]
    );
    return this._map(res.rows[0]);
  }

  async delete(id) {
    await getPool().query('DELETE FROM ical_feeds WHERE id = $1', [id]);
  }

  async updateLastSynced(id, lastSynced) {
    await getPool().query(
      'UPDATE ical_feeds SET last_synced = $2 WHERE id = $1',
      [id, lastSynced]
    );
  }
}

module.exports = PostgresICalFeedRepository;
