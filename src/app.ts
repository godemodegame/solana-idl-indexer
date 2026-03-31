import cors from 'cors';
import express from 'express';
import pinoHttp from 'pino-http';

import { logger } from './utils/logger.js';
import { IndexerController } from './controllers/indexer.controller.js';
import { TransactionController } from './controllers/transaction.controller.js';
import { TransactionRepository } from './repositories/transaction.repository.js';
import { IdlService } from './services/idl.service.js';
import { IndexerService } from './services/indexer.service.js';
import { RpcService } from './services/rpc.service.js';
import { createIndexerRouter } from './routes/indexer.routes.js';
import { createTransactionRouter } from './routes/transaction.routes.js';

export const createApp = () => {
  const app = express();
  const rpcService = new RpcService();
  const transactionRepository = new TransactionRepository();
  const idlService = new IdlService(rpcService.connection);
  const indexerController = new IndexerController(
    new IndexerService(rpcService, idlService, transactionRepository),
  );
  const transactionController = new TransactionController(transactionRepository);

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(
    pinoHttp({
      logger,
    }),
  );

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.use('/index', createIndexerRouter(indexerController));
  app.use('/transactions', createTransactionRouter(transactionController));

  app.use((error: Error & { status?: number; type?: string }, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error.type === 'entity.too.large' || error.status === 413) {
      response.status(413).json({ message: 'Request body is too large' });
      return;
    }

    logger.error({ err: error }, 'Unhandled application error');
    response.status(500).json({ message: 'Internal server error' });
  });

  return app;
};
