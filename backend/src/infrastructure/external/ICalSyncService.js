const nodeIcal = require('node-ical');

const toDateStr = (dt) => {
  const d = new Date(dt);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

class ICalSyncService {
  async fetchEvents(url) {
    const raw = await nodeIcal.async.fromURL(url);
    const bookings = [];

    for (const event of Object.values(raw)) {
      if (event.type !== 'VEVENT') continue;
      if (!event.start || !event.end) continue;

      const startDate = toDateStr(event.start);
      const endDate = toDateStr(event.end);

      if (endDate <= startDate) continue;

      bookings.push({
        externalId: event.uid,
        title: event.summary || 'Airbnb Reservation',
        startDate,
        endDate,
      });
    }

    return bookings;
  }
}

module.exports = ICalSyncService;
