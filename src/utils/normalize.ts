import { PublicKey } from '@solana/web3.js';

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export const normalizeForJson = (value: unknown): JsonValue => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value instanceof PublicKey) {
    return value.toBase58();
  }

  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return Buffer.from(value).toString('base64');
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeForJson(item));
  }

  if (typeof value === 'object') {
    if ('toBase58' in value && typeof value.toBase58 === 'function') {
      return String(value.toBase58());
    }

    if ('toString' in value && typeof value.toString === 'function' && value.constructor?.name === 'BN') {
      return value.toString();
    }

    return Object.entries(value).reduce<{ [key: string]: JsonValue }>((acc, [key, nestedValue]) => {
      acc[key] = normalizeForJson(nestedValue);
      return acc;
    }, {});
  }

  return String(value);
};
