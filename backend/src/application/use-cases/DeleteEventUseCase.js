class DeleteEventUseCase {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  async execute(id) {
    await this.eventRepository.delete(id);
  }
}

module.exports = DeleteEventUseCase;
