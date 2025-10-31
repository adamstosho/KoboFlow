# KoboFlow Relayer Backend

Production-ready relayer backend for processing KoboFlow voucher redemptions on Celo blockchain.

## Features

- ✅ **RESTful API** - Express.js backend with TypeScript
- ✅ **EIP-712 Signature Verification** - Validates voucher signatures
- ✅ **Batch Processing** - Supports redeeming multiple vouchers at once
- ✅ **Comprehensive Validation** - Checks expiry, nonce, balance, and more
- ✅ **Production Ready** - Logging, error handling, security headers
- ✅ **Health Checks** - Kubernetes-ready liveness and readiness probes
- ✅ **Authentication** - Optional API key authentication
- ✅ **Rate Limiting Ready** - Prepared for rate limiting middleware

## Prerequisites

- Node.js >= 18.x
- npm or pnpm
- A funded Celo wallet (testnet or mainnet)
- Relayer registered in RelayerRegistry contract

## Installation

```bash
cd apps/relayer
npm install
```

## Configuration

1. Copy the example environment file:
```bash
cp env.example .env
```

2. Update `.env` with your configuration:
```env
# Server
PORT=3001
NODE_ENV=development

# Blockchain
CHAIN_ID=11142220
RPC_URL=https://forno.celo-sepolia.celo-testnet.org

# Contracts (from your deployment)
VOUCHER_REGISTRY_ADDRESS=0x421cbc66233997Edf2A38d6065Bd928835a6966c
MERCHANT_ESCROW_ADDRESS=0xB4eF58Ae9969E2154589c829160805e48e17C312
RELAYER_REGISTRY_ADDRESS=0x143F18D860AcC3cc4E1CA332970FDE15ee120337
AGGREGATOR_ADDRESS=0xC8c68d39B84BD2a8A59d8F0C1dD1B7eE8C8b111a

# Relayer
RELAYER_PRIVATE_KEY=your_private_key_here

# Security (optional)
API_KEY=your_secure_api_key_here
```

## Running the Server

### Development Mode (with hot reload)
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

## API Endpoints

### Health Check
```bash
GET /api/health
```
Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 123.456,
  "service": "koboflow-relayer",
  "version": "1.0.0"
}
```

### Detailed Health Check
```bash
GET /api/health/detailed
```
Returns blockchain connection status, relayer info, and balance.

### Redeem Single Voucher
```bash
POST /api/vouchers/redeem
Content-Type: application/json
X-API-Key: your_api_key (if configured)

{
  "voucher": {
    "buyer": "0x...",
    "merchant": "0x...",
    "token": "0x...",
    "amount": "100000000000000000000",
    "nonce": "0",
    "expiry": 1735689600
  },
  "signature": "0x..."
}
```

Response:
```json
{
  "success": true,
  "data": {
    "txHash": "0x...",
    "status": "completed",
    "timestamp": 1735689600
  }
}
```

### Redeem Batch of Vouchers
```bash
POST /api/vouchers/redeem/batch
Content-Type: application/json
X-API-Key: your_api_key (if configured)

{
  "vouchers": [...],
  "signatures": [...]
}
```

### Check Voucher Status
```bash
GET /api/vouchers/status/:buyer/:nonce
```

Response:
```json
{
  "success": true,
  "data": {
    "status": "completed"
  }
}
```

## Testing the API

Using curl:
```bash
# Health check
curl http://localhost:3001/api/health

# Detailed health check
curl http://localhost:3001/api/health/detailed

# Redeem voucher (replace with your data)
curl -X POST http://localhost:3001/api/vouchers/redeem \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your_api_key" \
  -d '{
    "voucher": {
      "buyer": "0x...",
      "merchant": "0x...",
      "token": "0x...",
      "amount": "100000000000000000000",
      "nonce": "0",
      "expiry": 1735689600
    },
    "signature": "0x..."
  }'
```

## Validation Rules

The relayer validates vouchers before redemption:

1. ✅ **Signature Verification** - EIP-712 signature must be valid
2. ✅ **Expiry Check** - Voucher must not be expired
3. ✅ **Nonce Check** - Nonce must not have been used
4. ✅ **Token Check** - Token must be allowed in MerchantEscrow
5. ✅ **Balance Check** - Merchant must have sufficient escrow balance

## Logging

Logs are written to:
- Console (formatted based on environment)
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

## Error Handling

All errors are logged and returned in a consistent format:
```json
{
  "success": false,
  "error": "Error message",
  "details": []
}
```

## Security

- **Helmet** - Security headers
- **CORS** - Configurable CORS policy
- **API Key** - Optional API key authentication
- **Input Validation** - Zod schema validation
- **Rate Limiting** - Ready for rate limiting middleware

## Production Deployment

### Using PM2
```bash
npm run build
pm2 start dist/index.js --name koboflow-relayer
```

### Using Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

### Environment Variables for Production
- Set `NODE_ENV=production`
- Configure proper CORS origins
- Set a strong API key
- Use production RPC URL
- Enable metrics if needed

## Monitoring

### Health Check Endpoints
- `/api/health/live` - Liveness probe
- `/api/health/ready` - Readiness probe
- `/api/health/detailed` - Full system status

### Metrics
Logs include:
- Request/response times
- Transaction hashes
- Gas usage
- Error rates

## Troubleshooting

### Relayer not active
If you see "Relayer is not active" warning:
```bash
# Register your relayer in the RelayerRegistry contract
# Using hardhat console:
npx hardhat console --network sepolia
const registry = await ethers.getContractAt("RelayerRegistry", "0x143F18D860AcC3cc4E1CA332970FDE15ee120337")
await registry.registerRelayer("YOUR_RELAYER_ADDRESS", 100)
```

### Low balance
Fund your relayer wallet with testnet CELO:
```bash
# Get testnet funds from https://faucet.celo.org
```

### Connection errors
- Check RPC_URL is correct
- Verify network connectivity
- Ensure contract addresses are correct

## License

MIT


