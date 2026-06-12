class IEventRepository {
  async findByDateRange(startDate, endDate) { throw new Error('Not implemented'); }
  async findByExternalId(externalId) { throw new Error('Not implemented'); }
  async findByFeedId(feedId) { throw new Error('Not implemented'); }
  async create(event) { throw new Error('Not implemented'); }
  async delete(id) { throw new Error('Not implemented'); }
  async checkConflict(startDate, endDate) { throw new Error('Not implemented'); }
}

module.exports = IEventRepository;
