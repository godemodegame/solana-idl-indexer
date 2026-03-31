import { Request, Response } from 'express';

import { TransactionRepository } from '../repositories/transaction.repository.js';
import { normalizeForJson } from '../utils/normalize.js';

export class TransactionController {
  constructor(private readonly transactionRepository: TransactionRepository) {}

  getBySignature = async (request: Request, response: Response) => {
    const { signature } = request.params;
    const normalizedSignature = Array.isArray(signature) ? signature[0] : signature;
    const transaction = await this.transactionRepository.findBySignature(normalizedSignature);

    if (!transaction) {
      response.status(404).json({ message: 'Transaction not found' });
      return;
    }

    response.json(normalizeForJson(transaction));
  };

  list = async (request: Request, response: Response) => {
    const limit = Number(request.query.limit ?? 20);
    const offset = Number(request.query.offset ?? 0);

    const transactions = await this.transactionRepository.list({
      programId:
        typeof request.query.programId === 'string' && request.query.programId.length > 0
          ? request.query.programId
          : undefined,
      signer:
        typeof request.query.signer === 'string' && request.query.signer.length > 0
          ? request.query.signer
          : undefined,
      instructionName:
        typeof request.query.instructionName === 'string' && request.query.instructionName.length > 0
          ? request.query.instructionName
          : undefined,
      limit: Number.isNaN(limit) ? 20 : Math.min(Math.max(limit, 1), 100),
      offset: Number.isNaN(offset) ? 0 : Math.max(offset, 0),
    });

    response.json(normalizeForJson(transactions));
  };
}
