const { v4: uuidv4 } = require('uuid');
const ICalFeed = require('../../domain/entities/ICalFeed');

class AddICalFeedUseCase {
  constructor(feedRepository, syncICalFeedUseCase) {
    this.feedRepository = feedRepository;
    this.syncICalFeedUseCase = syncICalFeedUseCase;
  }

  async execute({ url, name }) {
    if (!url || !name) throw new Error('url and name are required');

    const created = await this.feedRepository.create(new ICalFeed({
      id: uuidv4(),
      url,
      name,
    }));

    try {
      await this.syncICalFeedUseCase.execute(created.id);
    } catch (err) {
      console.error('Initial sync failed:', err.message);
    }

    return created;
  }
}

module.exports = AddICalFeedUseCase;
