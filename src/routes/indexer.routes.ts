import { Router } from 'express';

import { IndexerController } from '../controllers/indexer.controller.js';

export const createIndexerRouter = (controller: IndexerController) => {
  const router = Router();

  router.post('/', controller.run);

  return router;
};
