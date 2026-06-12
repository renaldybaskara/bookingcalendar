class GetCalendarEventsUseCase {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  async execute({ startDate, endDate }) {
    return this.eventRepository.findByDateRange(startDate, endDate);
  }
}

module.exports = GetCalendarEventsUseCase;
