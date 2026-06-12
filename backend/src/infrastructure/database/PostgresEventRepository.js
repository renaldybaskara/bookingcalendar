const { getPool } = require('./Database');
const CalendarEvent = require('../../domain/entities/CalendarEvent');

class PostgresEventRepository {
  _map(row) {
    return new CalendarEvent({
      id: row.id,
      type: row.type,
      title: row.title,
      startDate: row.start_date,
      endDate: row.end_date,
      externalId: row.external_id,
      feedId: row.feed_id,
      createdAt: row.created_at,
    });
  }

  async findByDateRange(startDate, endDate) {
    const res = await getPool().query(
      'SELECT * FROM events WHERE start_date < $2 AND end_date > $1 ORDER BY start_date',
      [startDate, endDate]
    );
    return res.rows.map(r => this._map(r));
  }

  async findByExternalId(externalId) {
    const res = await getPool().query(
      'SELECT * FROM events WHERE external_id = $1',
      [externalId]
    );
    return res.rows[0] ? this._map(res.rows[0]) : null;
  }

  async findByFeedId(feedId) {
    const res = await getPool().query(
      'SELECT * FROM events WHERE feed_id = $1',
      [feedId]
    );
    return res.rows.map(r => this._map(r));
  }

  async create(event) {
    const res = await getPool().query(
      `INSERT INTO events (id, type, title, start_date, end_date, external_id, feed_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [event.id, event.type, event.title, event.startDate, event.endDate, event.externalId, event.feedId]
    );
    return this._map(res.rows[0]);
  }

  async upsertByExternalId(event) {
    const res = await getPool().query(
      `INSERT INTO events (id, type, title, start_date, end_date, external_id, feed_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (external_id)
       DO UPDATE SET title      = EXCLUDED.title,
                     start_date = EXCLUDED.start_date,
                     end_date   = EXCLUDED.end_date
       RETURNING *, (xmax = 0) AS inserted`,
      [event.id, event.type, event.title, event.startDate, event.endDate, event.externalId, event.feedId]
    );
    return res.rows[0];
  }

  async deleteByFeedIdNotInExternalIds(feedId, externalIds) {
    if (externalIds.length === 0) {
      await getPool().query('DELETE FROM events WHERE feed_id = $1', [feedId]);
      return;
    }
    await getPool().query(
      `DELETE FROM events WHERE feed_id = $1 AND external_id != ALL($2::text[])`,
      [feedId, externalIds]
    );
  }

  async delete(id) {
    await getPool().query('DELETE FROM events WHERE id = $1', [id]);
  }

  async checkConflict(startDate, endDate) {
    const res = await getPool().query(
      'SELECT id FROM events WHERE start_date < $2 AND end_date > $1',
      [startDate, endDate]
    );
    return res.rows.length > 0;
  }
}

module.exports = PostgresEventRepository;
