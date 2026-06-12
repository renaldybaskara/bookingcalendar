const { Router } = require('express');

module.exports = (useCases) => {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      res.json(await useCases.listFeeds.findAll());
    } catch (err) { next(err); }
  });

  router.post('/', async (req, res, next) => {
    try {
      const feed = await useCases.addICalFeed.execute(req.body);
      res.status(201).json(feed);
    } catch (err) { next(err); }
  });

  router.post('/sync-all', async (req, res, next) => {
    try {
      res.json(await useCases.syncAllFeeds.execute());
    } catch (err) { next(err); }
  });

  router.post('/:id/sync', async (req, res, next) => {
    try {
      res.json(await useCases.syncICalFeed.execute(req.params.id));
    } catch (err) { next(err); }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      await useCases.deleteICalFeed.execute(req.params.id);
      res.status(204).end();
    } catch (err) { next(err); }
  });

  return router;
};
