import { Prisma } from '@prisma/client';

import { prisma } from '../db/prisma.js';

type PersistTransactionInput = {
  programId: string;
  signature: string;
  slot: bigint;
  blockTime: bigint | null;
  success: boolean;
  fee: bigint | null;
  rawMessage: Prisma.InputJsonValue;
  rawMeta: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
  signers: string[];
  instructions: {
    programId: string;
    instructionIndex: number;
    name: string | null;
    accounts: Prisma.InputJsonValue;
    args: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput;
    rawData: string;
    isDecoded: boolean;
  }[];
};

export class TransactionRepository {
  async upsertTransaction(data: PersistTransactionInput) {
    const instructionsPayload = data.instructions.map((instruction) => ({
      programId: instruction.programId,
      instructionIndex: instruction.instructionIndex,
      name: instruction.name,
      accounts: instruction.accounts,
      args: instruction.args,
      rawData: instruction.rawData,
      isDecoded: instruction.isDecoded,
    }));

    return prisma.transaction.upsert({
      where: { signature: data.signature },
      create: {
        programId: data.programId,
        signature: data.signature,
        slot: data.slot,
        blockTime: data.blockTime,
        success: data.success,
        fee: data.fee,
        rawMessage: data.rawMessage,
        rawMeta: data.rawMeta,
        signers: {
          create: data.signers.map((signer) => ({ signer })),
        },
        instructions: {
          create: instructionsPayload,
        },
      },
      update: {
        slot: data.slot,
        blockTime: data.blockTime,
        success: data.success,
        fee: data.fee,
        rawMessage: data.rawMessage,
        rawMeta: data.rawMeta,
        signers: {
          deleteMany: {},
          create: data.signers.map((signer) => ({ signer })),
        },
        instructions: {
          deleteMany: {},
          create: instructionsPayload,
        },
      },
      include: {
        instructions: true,
        signers: true,
      },
    });
  }

  async findBySignature(signature: string) {
    return prisma.transaction.findUnique({
      where: { signature },
      include: {
        instructions: {
          orderBy: { instructionIndex: 'asc' },
        },
        signers: true,
      },
    });
  }

  async list(filters: {
    programId?: string;
    signer?: string;
    instructionName?: string;
    limit: number;
    offset: number;
  }) {
    return prisma.transaction.findMany({
      where: {
        programId: filters.programId,
        signers: filters.signer
          ? {
              some: { signer: filters.signer },
            }
          : undefined,
        instructions: filters.instructionName
          ? {
              some: { name: filters.instructionName },
            }
          : undefined,
      },
      include: {
        instructions: {
          orderBy: { instructionIndex: 'asc' },
        },
        signers: true,
      },
      orderBy: [{ slot: 'desc' }, { createdAt: 'desc' }],
      take: filters.limit,
      skip: filters.offset,
    });
  }
}
