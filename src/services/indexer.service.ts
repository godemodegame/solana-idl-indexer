import { VersionedTransactionResponse } from '@solana/web3.js';
import { Prisma } from '@prisma/client';

import { logger } from '../utils/logger.js';
import { normalizeForJson } from '../utils/normalize.js';
import { TransactionRepository } from '../repositories/transaction.repository.js';
import { DecoderService } from './decoder.service.js';
import { IdlService } from './idl.service.js';
import { RpcService } from './rpc.service.js';
import { IndexingRequest } from '../schemas/indexing.schema.js';

export class IndexerService {
  constructor(
    private readonly rpcService: RpcService,
    private readonly idlService: IdlService,
    private readonly transactionRepository: TransactionRepository,
  ) {}

  async run(input: IndexingRequest) {
    const idl = await this.idlService.load(input);
    const decoderService = new DecoderService(idl, input.programId);

    logger.info(
      {
        mode: input.mode,
        programId: input.programId,
        fromSlot: input.mode === 'slots' ? input.fromSlot.toString() : undefined,
        toSlot: input.mode === 'slots' ? input.toSlot.toString() : undefined,
        signatures: input.mode === 'signatures' ? input.signatures : undefined,
      },
      'Starting indexer',
    );

    const transactions =
      input.mode === 'signatures'
        ? await this.rpcService.getTransactionsBySignatures(input.signatures)
        : await this.rpcService.getTransactionsBySlotRange(
            input.fromSlot,
            input.toSlot,
          );

    let indexedCount = 0;
    let skippedCount = 0;

    for (const transaction of transactions) {
      const hasProgram = RpcService.isProgramInTransaction(transaction, input.programId);

      if (!hasProgram) {
        skippedCount += 1;
        continue;
      }

      const decodedInstructions = decoderService.decodeTransaction(transaction);

      if (decodedInstructions.length === 0) {
        skippedCount += 1;
        continue;
      }

      await this.persistTransaction(input.programId, transaction, decodedInstructions);
      indexedCount += 1;

      logger.info(
        {
          indexedCount,
          totalTransactions: transactions.length,
          signature: transaction.transaction.signatures[0],
        },
        'Indexed transaction',
      );
    }

    logger.info(
      {
        indexedCount,
        skippedCount,
        totalTransactions: transactions.length,
      },
      'Indexing finished',
    );

    return {
      programId: input.programId,
      mode: input.mode,
      indexedCount,
      skippedCount,
      totalTransactions: transactions.length,
    };
  }

  private async persistTransaction(
    programId: string,
    transaction: VersionedTransactionResponse,
    decodedInstructions: ReturnType<DecoderService['decodeTransaction']>,
  ) {
    const signature = transaction.transaction.signatures[0];
    const message = transaction.transaction.message;
    const signers = message.staticAccountKeys
      .slice(0, message.header.numRequiredSignatures)
      .map((key) => key.toBase58());

    const rawMeta = normalizeForJson(transaction.meta) as Prisma.InputJsonValue | null;

    return this.transactionRepository.upsertTransaction({
      programId,
      signature,
      slot: BigInt(transaction.slot),
      blockTime: transaction.blockTime ? BigInt(transaction.blockTime) : null,
      success: !transaction.meta?.err,
      fee: transaction.meta?.fee ? BigInt(transaction.meta.fee) : null,
      rawMessage: normalizeForJson(message) as Prisma.InputJsonValue,
      rawMeta: rawMeta ?? Prisma.JsonNull,
      signers,
      instructions: decodedInstructions.map((instruction) => ({
        ...instruction,
        accounts: instruction.accounts as Prisma.InputJsonValue,
        args: (instruction.args ?? Prisma.JsonNull) as Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput,
      })),
    });
  }
}
