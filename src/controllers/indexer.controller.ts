import { Request, Response } from 'express';

import { IndexerService } from '../services/indexer.service.js';
import { indexingRequestSchema } from '../schemas/indexing.schema.js';

export class IndexerController {
  constructor(private readonly indexerService: IndexerService) {}

  run = async (request: Request, response: Response) => {
    const parsed = indexingRequestSchema.safeParse(request.body);

    if (!parsed.success) {
      response.status(400).json({
        message: 'Invalid indexing request',
        errors: parsed.error.flatten(),
      });
      return;
    }

    const result = await this.indexerService.run(parsed.data);
    response.status(202).json(result);
  };
}
