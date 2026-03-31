# Superteam Ukraine Giveaway Task

## About Superteam Ukraine

Superteam Ukraine is part of Superteam, a global community of Solana builders. The team helps onboard new talent, runs bounties, and supports the Solana ecosystem in Ukraine, with a focus on growth and innovation in Web3.

## Mission

Learn to work with Solana RPC, understand transaction structure, and decode transactions via Anchor IDL. This is a foundational skill for developers who want to build infrastructure or analytics on top of Solana programs.

## Level

Beginner

## Scope

Build an indexer for Solana programs with the following functionality:

- Accept an IDL as a JSON file or as an IDL account address on the network
- Index transactions via RPC within a specified range of slots or signatures
- Decode instructions using Anchor IDL and store the results in a database
- Provide a REST API with two endpoints:
- Get data for a specific transaction by signature
- Get a list of transactions with filters by instruction name or signer
- Support configuration via environment variables such as RPC URL, DB connection, and program ID
- Provide Docker Compose to run the indexer together with the database in a single command
- Include basic logging for startup, indexing progress, and errors

## Stack

The stack and database are flexible. TypeScript or Rust can be used, and PostgreSQL or SQLite are both acceptable.

## Submission Requirements

Create a public GitHub repository with a README that includes:

- Architecture description
- Launch instructions
- API request examples

Also prepare a Twitter thread about:

- What was built
- Which technical decisions were made
- What was challenging
- What was learned

## Judging Criteria

- Correct instruction decoding via IDL
- Complete REST API
- Working Docker Compose
- Code quality and project structure
- README with instructions and examples

## Reward Structure

- 1st Place: 250 USDG
- 2nd Place: 200 USDG
- 3rd Place: 150 USDG
