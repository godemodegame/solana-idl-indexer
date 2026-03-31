# Solana Anchor IDL Indexer

Solana program indexer built with `TypeScript`, `Express`, `Prisma`, and `PostgreSQL`.

It can:

- accept an Anchor IDL as JSON in the request body
- accept an Anchor IDL account address from the network
- index transactions by slot range or explicit signatures
- decode program instructions with Anchor IDL
- store decoded results in PostgreSQL
- expose a REST API for transaction lookup and filtering

## Architecture

Request flow:

1. `POST /index` receives `programId`, IDL source, and indexing scope
2. `IdlService` loads the IDL from request JSON or on-chain IDL account
3. `RpcService` fetches transactions from Solana RPC by signatures or slot range
4. `DecoderService` decodes matching instructions with Anchor `BorshInstructionCoder`
5. `TransactionRepository` stores transactions, decoded instructions, and signers in PostgreSQL
6. `GET /transactions` and `GET /transactions/:signature` read indexed data from the database

Core modules:

- [src/app.ts](/Users/godemodegame/Documents/New project/src/app.ts): Express app and routes
- [src/services/rpc.service.ts](/Users/godemodegame/Documents/New project/src/services/rpc.service.ts): Solana RPC reads
- [src/services/idl.service.ts](/Users/godemodegame/Documents/New project/src/services/idl.service.ts): IDL loading from JSON or on-chain account
- [src/services/decoder.service.ts](/Users/godemodegame/Documents/New project/src/services/decoder.service.ts): instruction decoding
- [src/services/indexer.service.ts](/Users/godemodegame/Documents/New project/src/services/indexer.service.ts): indexing orchestration
- [src/repositories/transaction.repository.ts](/Users/godemodegame/Documents/New project/src/repositories/transaction.repository.ts): persistence and query layer
- [prisma/schema.prisma](/Users/godemodegame/Documents/New project/prisma/schema.prisma): database schema

## Data Model

- `transactions`: program id, signature, slot, success flag, fee, raw message, raw meta
- `instructions`: decoded or undecoded program instructions with accounts, args, and raw instruction data
- `transaction_signers`: normalized signer addresses for filtering

## Environment Variables

See [.env.example](/Users/godemodegame/Documents/New project/.env.example).

Required:

- `RPC_URL`: Solana RPC endpoint
- `DATABASE_URL`: PostgreSQL connection string

Optional:

- `PORT`: API port, default `3000`
- `LOG_LEVEL`: logger level

Example for Docker Compose:

```env
PORT=3000
NODE_ENV=development
LOG_LEVEL=info
RPC_URL=https://api.mainnet-beta.solana.com
DATABASE_URL=postgresql://postgres:postgres@db:5432/solana_indexer?schema=public
```

## Run With Docker

1. Copy `.env.example` to `.env`
2. Set `RPC_URL`
3. Start the stack:

```bash
docker compose up --build
```

Services:

- `db`: PostgreSQL
- `api`: Express API at `http://localhost:3000`

## Run Locally

If you want to run without Docker, use a local PostgreSQL instance and replace `db` with `localhost` in `DATABASE_URL`.

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

## API

### `POST /index`

Starts indexing for one program.

Request body supports two tested IDL modes:

- `idl`: pass the full IDL JSON in the request
- `idlAccountAddress`: fetch the IDL from the network

It also supports two indexing modes:

- `mode: "signatures"`
- `mode: "slots"`

### Example: index by signatures with JSON IDL

```bash
curl -X POST http://localhost:3000/index \
  -H "Content-Type: application/json" \
  --data @index-request.json
```

Example body:

```json
{
  "programId": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
  "idl": {
    "address": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    "metadata": {
      "name": "pump_amm",
      "version": "0.1.0",
      "spec": "0.1.0"
    },
    "instructions": []
  },
  "mode": "signatures",
  "signatures": [
    "5PXbN1cqmqVF4U9p9MbrtPKeNYHzsXZFL4shX5sYi195LHzs9QFytJqv2MN2nsYBxYmeBw7f6DVCnyyZQ9dtLBeJ"
  ]
}
```

### Example: index by slot range with JSON IDL

```bash
curl -X POST http://localhost:3000/index \
  -H "Content-Type: application/json" \
  --data @index-request.json
```

Example body:

```json
{
  "programId": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
  "idl": {
    "address": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    "metadata": {
      "name": "pump_amm",
      "version": "0.1.0",
      "spec": "0.1.0"
    },
    "instructions": []
  },
  "mode": "slots",
  "fromSlot": "410063566",
  "toSlot": "410063566"
}
```

### Example: index by signatures with on-chain IDL account

```bash
curl -X POST http://localhost:3000/index \
  -H "Content-Type: application/json" \
  --data '{
    "programId": "pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA",
    "idlAccountAddress": "5fLnXNNoZcZt9Qku6HARM3un3Ttm2cGsR7gN9Zp1R7h3",
    "mode": "signatures",
    "signatures": [
      "5PXbN1cqmqVF4U9p9MbrtPKeNYHzsXZFL4shX5sYi195LHzs9QFytJqv2MN2nsYBxYmeBw7f6DVCnyyZQ9dtLBeJ"
    ]
  }'
```

### `GET /transactions/:signature`

Returns one indexed transaction by signature.

```bash
curl "http://localhost:3000/transactions/5PXbN1cqmqVF4U9p9MbrtPKeNYHzsXZFL4shX5sYi195LHzs9QFytJqv2MN2nsYBxYmeBw7f6DVCnyyZQ9dtLBeJ"
```

### `GET /transactions`

Returns indexed transactions with filters.

Supported query params:

- `programId`
- `instructionName`
- `signer`
- `limit`
- `offset`

Examples:

```bash
curl "http://localhost:3000/transactions?programId=pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA"
```

```bash
curl "http://localhost:3000/transactions?programId=pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA&instructionName=sell"
```

```bash
curl "http://localhost:3000/transactions?programId=pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA&signer=AQaCmTd6xwGfvqhygifNzjyAj18fiSwGkw2bXE3xrGeg"
```

## Logging

The service logs:

- API startup
- IDL loading source
- indexing start
- per-transaction indexing progress
- indexing summary
- request errors

## Notes

- The indexer stores only transactions that contain at least one instruction for the requested program.
- Instructions that fail Anchor decoding are still stored with `isDecoded: false` and raw instruction data.
- Current implementation indexes top-level instructions for the target program.

## Status

Verified end-to-end:

- indexing by `signatures`
- indexing by `slots`
- IDL via JSON request body
- IDL via on-chain `idlAccountAddress`
- transaction lookup by signature
- transaction list filters by `instructionName` and `signer`
