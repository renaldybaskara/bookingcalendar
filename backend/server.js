require('dotenv').config();
const app = require('./src/presentation/app');
const ICalScheduler = require('./src/infrastructure/scheduler/ICalScheduler');
const container = require('./src/container');
const { runMigrations } = require('./src/infrastructure/database/Database');

const PORT = process.env.PORT || 3001;
const SYNC_CRON = process.env.SYNC_CRON || '0 * * * *';

runMigrations()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend running on port ${PORT}`);
      const scheduler = new ICalScheduler(container.useCases.syncAllFeeds);
      scheduler.start(SYNC_CRON);
    });
  })
  .catch((err) => {
    console.error('Migration failed, shutting down:', err);
    process.exit(1);
  });
