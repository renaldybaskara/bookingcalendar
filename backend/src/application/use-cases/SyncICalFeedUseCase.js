const { v4: uuidv4 } = require('uuid');
const CalendarEvent = require('../../domain/entities/CalendarEvent');

class SyncICalFeedUseCase {
  constructor(feedRepository, eventRepository, icalSyncService) {
    this.feedRepository = feedRepository;
    this.eventRepository = eventRepository;
    this.icalSyncService = icalSyncService;
  }

  async execute(feedId) {
    const feed = await this.feedRepository.findById(feedId);
    if (!feed) throw new Error('Feed not found');

    const remoteEvents = await this.icalSyncService.fetchEvents(feed.url);
    let inserted = 0;
    let updated = 0;

    for (const e of remoteEvents) {
      const row = await this.eventRepository.upsertByExternalId(new CalendarEvent({
        id: uuidv4(),
        type: 'airbnb',
        title: e.title,
        startDate: e.startDate,
        endDate: e.endDate,
        externalId: e.externalId,
        feedId,
      }));
      if (row.inserted) inserted++; else updated++;
    }

    // delete events cancelled from the .ics
    const remoteIds = remoteEvents.map(e => e.externalId);
    await this.eventRepository.deleteByFeedIdNotInExternalIds(feedId, remoteIds);

    await this.feedRepository.updateLastSynced(feedId, new Date().toISOString());
    return { synced: inserted, updated, total: remoteEvents.length };
  }
}

module.exports = SyncICalFeedUseCase;
