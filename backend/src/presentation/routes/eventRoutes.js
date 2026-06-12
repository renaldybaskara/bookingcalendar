const { Router } = require('express');

module.exports = (useCases) => {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const { start, end } = req.query;
      if (!start || !end) return res.status(400).json({ error: 'start and end are required' });
      const events = await useCases.getCalendarEvents.execute({ startDate: start, endDate: end });
      res.json(events);
    } catch (err) { next(err); }
  });

  router.post('/booking', async (req, res, next) => {
    try {
      const event = await useCases.createBooking.execute(req.body);
      res.status(201).json(event);
    } catch (err) { next(err); }
  });

  router.post('/block', async (req, res, next) => {
    try {
      const event = await useCases.blockDates.execute(req.body);
      res.status(201).json(event);
    } catch (err) { next(err); }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      await useCases.deleteEvent.execute(req.params.id);
      res.status(204).end();
    } catch (err) { next(err); }
  });

  return router;
};
