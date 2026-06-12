class SyncAllFeedsUseCase {
  constructor(feedRepository, syncICalFeedUseCase) {
    this.feedRepository = feedRepository;
    this.syncICalFeedUseCase = syncICalFeedUseCase;
  }

  async execute() {
    const feeds = await this.feedRepository.findAll();
    const results = [];

    for (const feed of feeds) {
      try {
        const result = await this.syncICalFeedUseCase.execute(feed.id);
        results.push({ feedId: feed.id, name: feed.name, ...result });
      } catch (err) {
        results.push({ feedId: feed.id, name: feed.name, error: err.message });
      }
    }

    return results;
  }
}

module.exports = SyncAllFeedsUseCase;
