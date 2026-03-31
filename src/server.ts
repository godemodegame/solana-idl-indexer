import { env } from './config/env.js';
import { prisma } from './db/prisma.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const bootstrap = async () => {
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'HTTP server started');
  });

  const shutdown = async () => {
    logger.info('Shutting down application');
    await prisma.$disconnect();
    server.close();
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

bootstrap().catch(async (error) => {
  logger.error({ err: error }, 'Failed to start application');
  await prisma.$disconnect();
  process.exit(1);
});
