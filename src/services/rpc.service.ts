import { Connection, Finality, GetVersionedTransactionConfig, PublicKey, VersionedTransactionResponse } from '@solana/web3.js';

import { env } from '../config/env.js';

const TX_CONFIG: GetVersionedTransactionConfig = {
  commitment: 'confirmed' satisfies Finality,
  maxSupportedTransactionVersion: 0,
};

export class RpcService {
  readonly connection: Connection;

  constructor(rpcUrl = env.RPC_URL) {
    this.connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
    });
  }

  async getTransaction(signature: string): Promise<VersionedTransactionResponse | null> {
    return this.connection.getTransaction(signature, TX_CONFIG);
  }

  async getTransactionsBySignatures(signatures: string[]): Promise<VersionedTransactionResponse[]> {
    const transactions = await Promise.all(signatures.map((signature) => this.getTransaction(signature)));
    return transactions.filter((transaction): transaction is VersionedTransactionResponse => transaction !== null);
  }

  async getTransactionsBySlotRange(fromSlot: bigint, toSlot: bigint): Promise<VersionedTransactionResponse[]> {
    const start = Number(fromSlot);
    const end = Number(toSlot);
    const slots = await this.connection.getBlocks(start, end, 'confirmed');
    const transactions: VersionedTransactionResponse[] = [];

    for (const slot of slots) {
      const block = await this.connection.getBlock(slot, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
        rewards: false,
        transactionDetails: 'full',
      });

      if (!block) {
        continue;
      }

      for (const transaction of block.transactions) {
        transactions.push({
          ...transaction,
          slot,
        });
      }
    }

    return transactions;
  }

  static isProgramInTransaction(
    transaction: VersionedTransactionResponse,
    programId: string,
  ): boolean {
    const accountKeys = RpcService.getAllAccountKeys(transaction).map((key) => key.toBase58());
    return accountKeys.includes(new PublicKey(programId).toBase58());
  }

  static getAllAccountKeys(transaction: VersionedTransactionResponse): PublicKey[] {
    const staticKeys = transaction.transaction.message.staticAccountKeys;
    const loadedWritable =
      transaction.meta?.loadedAddresses?.writable?.map((key) => new PublicKey(key)) ?? [];
    const loadedReadonly =
      transaction.meta?.loadedAddresses?.readonly?.map((key) => new PublicKey(key)) ?? [];

    return [...staticKeys, ...loadedWritable, ...loadedReadonly];
  }
}
