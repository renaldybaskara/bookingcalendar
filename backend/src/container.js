const { runMigrations } = require('./infrastructure/database/Database');
const PostgresEventRepository = require('./infrastructure/database/PostgresEventRepository');
const PostgresICalFeedRepository = require('./infrastructure/database/PostgresICalFeedRepository');
const ICalSyncService = require('./infrastructure/external/ICalSyncService');

const CreateBookingUseCase = require('./application/use-cases/CreateBookingUseCase');
const BlockDatesUseCase = require('./application/use-cases/BlockDatesUseCase');
const DeleteEventUseCase = require('./application/use-cases/DeleteEventUseCase');
const GetCalendarEventsUseCase = require('./application/use-cases/GetCalendarEventsUseCase');
const AddICalFeedUseCase = require('./application/use-cases/AddICalFeedUseCase');
const DeleteICalFeedUseCase = require('./application/use-cases/DeleteICalFeedUseCase');
const SyncICalFeedUseCase = require('./application/use-cases/SyncICalFeedUseCase');
const SyncAllFeedsUseCase = require('./application/use-cases/SyncAllFeedsUseCase');

const eventRepo = new PostgresEventRepository();
const feedRepo = new PostgresICalFeedRepository();
const icalService = new ICalSyncService();

const syncICalFeedUseCase = new SyncICalFeedUseCase(feedRepo, eventRepo, icalService);

module.exports = {
  runMigrations,
  useCases: {
    createBooking: new CreateBookingUseCase(eventRepo),
    blockDates: new BlockDatesUseCase(eventRepo),
    deleteEvent: new DeleteEventUseCase(eventRepo),
    getCalendarEvents: new GetCalendarEventsUseCase(eventRepo),
    addICalFeed: new AddICalFeedUseCase(feedRepo, syncICalFeedUseCase),
    deleteICalFeed: new DeleteICalFeedUseCase(feedRepo),
    syncICalFeed: syncICalFeedUseCase,
    syncAllFeeds: new SyncAllFeedsUseCase(feedRepo, syncICalFeedUseCase),
    listFeeds: feedRepo,
  },
};
