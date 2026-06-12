class ICalFeed {
  constructor({ id, url, name, lastSynced, createdAt }) {
    this.id = id;
    this.url = url;
    this.name = name;
    this.lastSynced = lastSynced || null;
    this.createdAt = createdAt || null;
  }
}

module.exports = ICalFeed;
