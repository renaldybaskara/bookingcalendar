class ICalFeedRepository {
  async findAll() { throw new Error('Not implemented'); }
  async findById(id) { throw new Error('Not implemented'); }
  async create(feed) { throw new Error('Not implemented'); }
  async delete(id) { throw new Error('Not implemented'); }
  async updateLastSynced(id, lastSynced) { throw new Error('Not implemented'); }
}

module.exports = ICalFeedRepository;
