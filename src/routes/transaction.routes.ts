import { Router } from 'express';

import { TransactionController } from '../controllers/transaction.controller.js';

export const createTransactionRouter = (controller: TransactionController) => {
  const router = Router();

  router.get('/', controller.list);
  router.get('/:signature', controller.getBySignature);

  return router;
};
