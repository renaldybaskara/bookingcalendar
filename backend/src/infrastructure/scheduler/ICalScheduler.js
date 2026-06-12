const cron = require('node-cron');

class ICalScheduler {
  constructor(syncAllFeedsUseCase) {
    this.syncAllFeedsUseCase = syncAllFeedsUseCase;
    this.running = false;
  }

  start(schedule) {
    cron.schedule(schedule, async () => {
      if (this.running) {
        console.log('[scheduler] Previous sync still running, skipping this tick');
        return;
      }
      this.running = true;
      console.log(`[scheduler] Running iCal sync — ${new Date().toISOString()}`);
      try {
        const results = await this.syncAllFeedsUseCase.execute();
        const total = results.reduce((s, r) => s + (r.synced || 0), 0);
        const failed = results.filter(r => r.error);
        console.log(`[scheduler] Sync complete — ${total} new event(s) across ${results.length} feed(s)${failed.length ? `, ${failed.length} failed` : ''}`);
        failed.forEach(r => console.error(`[scheduler] Feed "${r.name}" failed: ${r.error}`));
      } catch (err) {
        console.error('[scheduler] Sync error:', err.message);
      } finally {
        this.running = false;
      }
    });

    console.log(`[scheduler] iCal auto-sync scheduled: "${schedule}"`);
  }
}

module.exports = ICalScheduler;
