# KoboFlow Smart Contracts

This directory contains the smart contracts for the KoboFlow payment system, built on Celo blockchain.

## Overview

KoboFlow is a decentralized payment system that enables merchants to accept payments through vouchers signed by buyers. The system consists of four main contracts:

- **MerchantEscrow**: Manages token escrows for merchants
- **RelayerRegistry**: Manages relayer whitelist and fees
- **VoucherRegistry**: Handles voucher redemption with EIP-712 signature verification
- **Aggregator**: Provides batch processing capabilities using Merkle proofs

## Contracts

### MerchantEscrow
- Manages token deposits and withdrawals for merchants
- Implements access control and pausable functionality
- Supports multiple ERC20 tokens
- Provides emergency withdrawal capabilities

### RelayerRegistry
- Manages relayer whitelist and fee structure
- Implements role-based access control
- Supports dynamic fee updates
- Provides relayer activation/deactivation

### VoucherRegistry
- Handles voucher redemption with EIP-712 signature verification
- Implements nonce-based replay protection
- Supports batch voucher processing
- Integrates with MerchantEscrow for fund transfers

### Aggregator
- Provides batch processing capabilities using Merkle proofs
- Enables efficient settlement of multiple transactions
- Implements access control and pausable functionality
- Integrates with MerchantEscrow and RelayerRegistry

## Installation

```bash
npm install
```

## Configuration

1. Copy the environment template:
```bash
cp env.template .env
```

2. Update the `.env` file with your configuration:
- Set your private key for deployment
- Configure RPC URLs for Celo networks
- Set Celoscan API key for contract verification

## Compilation

```bash
npm run compile
```

## Testing

Run the test suite:
```bash
npm test
```

Run tests with coverage:
```bash
npm run coverage
```

## Deployment

Deploy to Celo Sepolia testnet:
```bash
npm run deploy:sepolia
```

Deploy to Celo mainnet:
```bash
npm run deploy:celo
```

## Scripts

### Deposit Script
Example script for depositing tokens to escrow:
```bash
npx hardhat run scripts/deposit.ts --network celo-sepolia
```

### Redeem Script
Example script for redeeming vouchers:
```bash
npx hardhat run scripts/redeem.ts --network celo-sepolia
```

## Integration

### Relayer Node
See `integration/relayer-node.ts` for a complete relayer node implementation example.

### Frontend
See `integration/frontend-eip712.ts` for frontend integration with EIP-712 signing.

## Network Configuration

The contracts are configured for:
- **Celo Sepolia Testnet**: Chain ID 11142220
- **Celo Mainnet**: Chain ID 42220

## Security Features

- **Access Control**: Role-based permissions for all critical functions
- **Pausable**: Emergency pause functionality for all contracts
- **Reentrancy Protection**: Guards against reentrancy attacks
- **Signature Verification**: EIP-712 typed data signing for vouchers
- **Nonce Management**: Replay protection for vouchers
- **Merkle Proofs**: Efficient batch processing with cryptographic verification

## Gas Optimization

- Efficient storage layout
- Minimal external calls
- Batch processing capabilities
- Optimized for Celo's gas model

## Testing

The test suite includes:
- Unit tests for all contract functions
- Integration tests for cross-contract interactions
- Edge case testing
- Gas usage analysis
- Coverage reporting

## Deployment Checklist

- [ ] Set up environment variables
- [ ] Deploy contracts to testnet
- [ ] Verify contracts on Celoscan
- [ ] Run integration tests
- [ ] Deploy to mainnet
- [ ] Update frontend with contract addresses

## Support

For questions or issues, please refer to the project documentation or contact the development team.

## License

MIT License - see LICENSE file for details.