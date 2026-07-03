# Trade Ethereum Wallet

A contract-based wallet service for **Ethereum and ERC-20 tokens**, built for cryptocurrency trading platforms. The service manages the full lifecycle of on-chain deposits and withdrawals — generating per-user deposit addresses, monitoring the blockchain for incoming funds, sweeping ("flushing") received funds into a central mother wallet, and processing admin-approved withdrawals.

It interacts with a custom Ethereum Wallet Smart Contract (a forwarder-based mother/child wallet architecture) and is written in **TypeScript** on **Node.js**, exposing a REST API via Express and persisting state in **MongoDB**.

## Features

- **Contract-based mother wallet** — deploys and manages a central smart-contract wallet that owns funds and forwards deposits.
- **HD-style deposit address generation** — maintains a buffer of pre-generated deposit (forwarder) addresses for users, refilled automatically via a cron job.
- **Real-time transaction monitoring** — subscribes to the chain (with primary, Infura secondary, and Geth tertiary RPC/WebSocket fallbacks) to detect incoming ETH and ERC-20 transfers.
- **Automatic token flushing** — sweeps deposited ETH and ERC-20 tokens from user forwarder addresses into the mother wallet.
- **ERC-20 token management** — add, remove, and list supported ERC-20 tokens at runtime.
- **Withdrawal processing** — handles admin-approved withdrawal requests with a managed transaction queue, nonce management, and dynamic gas pricing.
- **Fee account management** — monitors and tops up the fee (gas) account, with email notifications when balances run low.
- **Cold / hardware wallet integration** — syncs balances and updates with external cold and hardware wallet services.
- **JWT-authenticated REST API** — secured endpoints for wallet, deposit, token, and withdrawal operations.
- **Transaction notifications** — notifies the trading platform backend of confirmed deposits and transfers.

## Architecture

The codebase is organized into composable modules under `src/modules`:

| Module | Responsibility |
| --- | --- |
| `MotherWallet` | Deploys/loads the central smart-contract wallet and exposes its instance |
| `ContractMethods` | Wraps smart-contract calls (send ether, forward, flush, etc.) |
| `DepositAddressGenerator` | Cron job that keeps a buffer of free user deposit addresses |
| `TransactionMonitor` | Watches the chain for incoming ETH / ERC-20 transactions |
| `TokenFlusher` | Sweeps deposited funds into the mother wallet |
| `TokenManager` | Manages supported ERC-20 tokens |
| `Transaction` (+ `GasPrice`, `Nonce`) | Builds, signs, and sends transactions |
| `TransactionQueue` | Serializes outbound transactions |
| `TransactionNotifier` | Notifies the platform backend of on-chain events |
| `FeeAccount` / `FeeAccountManager` | Manages and replenishes the gas-fee account |
| `ForwarderUpdate` | Updates forwarder contract references |
| `DatabaseManager` | Mongoose models and DB access (wallets, addresses, transactions, tokens, queue) |
| `WebTokenAuthenticator` | JWT authentication for the API |
| `ErrorHandler` / `UtilityModule` | Error reporting (Airbrake) and shared helpers |

The Express server (`src/server`) wires controllers for wallet, deposit-address, token, and withdrawal operations.

## API Endpoints

All routes are POST unless noted otherwise.

| Endpoint | Description |
| --- | --- |
| `/create_wallet` | Create the mother wallet |
| `/reset_wallet` | Reset the mother wallet |
| `/initiate_wallet` | Initialize the wallet contract |
| `/fee_account` | Create the fee account |
| `/mother_wallet/:coin` | Get mother wallet balance for a coin |
| `/mother_wallet_transactions/:coin` | List mother wallet transactions |
| `/update_coldwallet/` | Sync cold wallet (GET to fetch, POST to update) |
| `/update_hardwarewallet/` | Sync hardware wallet (GET to fetch, POST to update) |
| `/start_address_buffer` | Start the deposit-address generator |
| `/stop_address_buffer` | Stop the deposit-address generator |
| `/add_erc20`, `/remove_erc20`, `/list_erc20` | Manage supported ERC-20 tokens |
| `/manual_token_flush/:coin/:to` | Manually flush a token to an address |
| `/wallet_creations_service/:coin` | Fetch a deposit ETH address for a user |
| `/wallet_details_service/:coin` | Get deposit address balances |
| `/user_deposit_list/:coin` | List a user's deposits |
| `/admin_aprove_withdrawal_request/:coin` | Process an admin-approved withdrawal |

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Web framework:** Express
- **Blockchain:** web3.js, solc, abi-decoder, human-standard-token-abi
- **Database:** MongoDB via Mongoose
- **Auth:** JSON Web Tokens
- **Scheduling:** node-cron
- **Notifications:** Nodemailer, Airbrake
- **Process management:** PM2

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB
- Access to an Ethereum JSON-RPC / WebSocket node (with optional Infura and Geth fallbacks)

### Installation

```bash
npm install
```

### Configuration

Create a `.env` file with the required environment variables, for example:

```
PORT=3000
BLOCKCHAIN_HOST=localhost
JSONRPC_PORT=8545
WS_PORT=8546
INFURA_NETWORK=mainnet
INFURA_KEY=your_infura_key
GETH_HOST=localhost
COLD_WALLET_HOST=your_cold_wallet_host
# ...plus MongoDB, mail, and Airbrake credentials
```

### Build & Run

```bash
# Compile TypeScript to JavaScript
npm run compile

# Start the web server
npm start

# Generate developer documentation (ESDoc)
npm run devDocs
```

The compiled entry point is `js/bin/main.js`, launched with the CLI argument `--start webServerStart`.

## License

ISC © Dwip Kumar Paul
