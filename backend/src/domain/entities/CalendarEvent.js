class CalendarEvent {
  constructor({ id, type, title, startDate, endDate, externalId, feedId, createdAt }) {
    this.id = id;
    this.type = type;
    this.title = title || null;
    this.startDate = startDate;
    this.endDate = endDate;
    this.externalId = externalId || null;
    this.feedId = feedId || null;
    this.createdAt = createdAt || null;
  }
}

module.exports = CalendarEvent;
