import { AnchorProvider, Idl, Wallet } from '@coral-xyz/anchor';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { inflate } from 'pako';

import { decodeIdlAccount } from '@coral-xyz/anchor/dist/esm/idl.js';

import { logger } from '../utils/logger.js';
import { IndexingRequest } from '../schemas/indexing.schema.js';

class NodeWallet implements Wallet {
  constructor(readonly payer: Keypair) {}

  async signAllTransactions<T>(transactions: T[]): Promise<T[]> {
    return transactions;
  }

  async signTransaction<T>(transaction: T): Promise<T> {
    return transaction;
  }

  get publicKey(): PublicKey {
    return this.payer.publicKey;
  }
}

export class IdlService {
  constructor(private readonly connection: Connection) {}

  async load(input: Pick<IndexingRequest, 'idl' | 'idlPath' | 'idlAccountAddress'>): Promise<Idl> {
    if (input.idl) {
      logger.info('Loading IDL from request payload');
      return input.idl as Idl;
    }

    if (input.idlPath) {
      const resolvedPath = path.resolve(process.cwd(), input.idlPath);
      logger.info({ resolvedPath }, 'Loading IDL from JSON file');
      const content = await fs.readFile(resolvedPath, 'utf-8');
      return JSON.parse(content) as Idl;
    }

    if (!input.idlAccountAddress) {
      throw new Error('IDL source is not configured');
    }

    logger.info({ idlAccountAddress: input.idlAccountAddress }, 'Fetching IDL from chain');
    const wallet = new NodeWallet(Keypair.generate());
    const provider = new AnchorProvider(this.connection, wallet, { commitment: 'confirmed' });
    const accountInfo = await provider.connection.getAccountInfo(new PublicKey(input.idlAccountAddress));

    if (!accountInfo) {
      throw new Error('Unable to fetch IDL account from the network');
    }

    const decodedAccount = decodeIdlAccount(Buffer.from(accountInfo.data.slice(8)));
    const inflatedIdl = inflate(decodedAccount.data);
    const idlJson = new TextDecoder().decode(inflatedIdl);

    return JSON.parse(idlJson) as Idl;
  }
}
