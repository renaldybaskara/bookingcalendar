class DeleteICalFeedUseCase {
  constructor(feedRepository) {
    this.feedRepository = feedRepository;
  }

  async execute(id) {
    await this.feedRepository.delete(id);
  }
}

module.exports = DeleteICalFeedUseCase;
