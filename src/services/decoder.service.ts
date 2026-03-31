import { BorshInstructionCoder, Idl } from '@coral-xyz/anchor';
import { PublicKey, VersionedTransactionResponse } from '@solana/web3.js';

import { RpcService } from './rpc.service.js';
import { normalizeForJson } from '../utils/normalize.js';

export type DecodedInstructionRecord = {
  programId: string;
  instructionIndex: number;
  name: string | null;
  accounts: ReturnType<typeof normalizeForJson>;
  args: ReturnType<typeof normalizeForJson> | null;
  rawData: string;
  isDecoded: boolean;
};

export class DecoderService {
  private readonly coder: BorshInstructionCoder;
  private readonly programId: string;

  constructor(idl: Idl, programId: string) {
    this.coder = new BorshInstructionCoder(idl);
    this.programId = new PublicKey(programId).toBase58();
  }

  decodeTransaction(transaction: VersionedTransactionResponse): DecodedInstructionRecord[] {
    const accountKeys = RpcService.getAllAccountKeys(transaction);
    const results: DecodedInstructionRecord[] = [];

    transaction.transaction.message.compiledInstructions.forEach((instruction, index) => {
      const programKey = accountKeys[instruction.programIdIndex];
      const programId = programKey?.toBase58();

      if (!programId || programId !== this.programId) {
        return;
      }

      const rawDataBuffer = Buffer.from(instruction.data);
      const accounts = instruction.accountKeyIndexes.map((accountIndex, accountPosition) => ({
        index: accountPosition,
        pubkey: accountKeys[accountIndex]?.toBase58() ?? null,
      }));
      const rawData = rawDataBuffer.toString('base64');

      let decoded: ReturnType<BorshInstructionCoder['decode']> | null = null;

      try {
        decoded = this.coder.decode(rawDataBuffer);
      } catch {
        decoded = null;
      }

      if (!decoded) {
        results.push({
          programId,
          instructionIndex: index,
          name: null,
          accounts: normalizeForJson(accounts),
          args: null,
          rawData,
          isDecoded: false,
        });
        return;
      }

      results.push({
        programId,
        instructionIndex: index,
        name: decoded.name,
        accounts: normalizeForJson(accounts),
        args: normalizeForJson(decoded.data),
        rawData,
        isDecoded: true,
      });
    });

    return results;
  }
}
