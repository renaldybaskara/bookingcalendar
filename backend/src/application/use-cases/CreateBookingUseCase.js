const { v4: uuidv4 } = require('uuid');
const CalendarEvent = require('../../domain/entities/CalendarEvent');

class CreateBookingUseCase {
  constructor(eventRepository) {
    this.eventRepository = eventRepository;
  }

  async execute({ guestName, startDate, endDate }) {
    if (!guestName || !startDate || !endDate) {
      throw new Error('guestName, startDate, and endDate are required');
    }
    if (new Date(startDate) >= new Date(endDate)) {
      throw new Error('startDate must be before endDate');
    }

    const conflict = await this.eventRepository.checkConflict(startDate, endDate);
    if (conflict) throw new Error('Date range is not available');

    return this.eventRepository.create(new CalendarEvent({
      id: uuidv4(),
      type: 'direct',
      title: guestName,
      startDate,
      endDate,
    }));
  }
}

module.exports = CreateBookingUseCase;
