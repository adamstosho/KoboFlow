# KoboFlow Relayer - Quick Setup Guide

## 🚀 Quick Start (5 minutes)

### Step 1: Install Dependencies
```bash
cd /root/KoboFlow/apps/relayer
npm install
```

### Step 2: Configure Environment
```bash
# Copy example environment file
cp env.example .env

# Edit .env with your values
nano .env  # or use your preferred editor
```

Required values in `.env`:
```env
PORT=3001
RPC_URL=https://forno.celo-sepolia.celo-testnet.org

# Your deployed contracts
VOUCHER_REGISTRY_ADDRESS=0x421cbc66233997Edf2A38d6065Bd928835a6966c
MERCHANT_ESCROW_ADDRESS=0xB4eF58Ae9969E2154589c829160805e48e17C312
RELAYER_REGISTRY_ADDRESS=0x143F18D860AcC3cc4E1CA332970FDE15ee120337
AGGREGATOR_ADDRESS=0xC8c68d39B84BD2a8A59d8F0C1dD1B7eE8C8b111a

# Your relayer private key (KEEP SECRET!)
RELAYER_PRIVATE_KEY=your_relayer_private_key_here
```

### Step 3: Start the Server
```bash
# Development mode (with hot reload)
npm run dev

# OR build and run in production mode
npm run build
npm start
```

### Step 4: Test the Server
Open another terminal:
```bash
# Health check
curl http://localhost:3001/api/health

# Detailed health check
curl http://localhost:3001/api/health/detailed
```

## 📋 What You Just Built

✅ **Production-ready REST API** for voucher redemption  
✅ **EIP-712 signature verification** built-in  
✅ **Comprehensive validation** (expiry, nonce, balance, etc.)  
✅ **Batch processing** support  
✅ **Health check endpoints** for monitoring  
✅ **Structured logging** with Winston  
✅ **Security** with Helmet and CORS  
✅ **Type-safe** with TypeScript and Zod  

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Basic health check |
| `/api/health/detailed` | GET | Full system status |
| `/api/vouchers/redeem` | POST | Redeem single voucher |
| `/api/vouchers/redeem/batch` | POST | Redeem multiple vouchers |
| `/api/vouchers/status/:buyer/:nonce` | GET | Check voucher status |

## 🧪 Example Request

```bash
curl -X POST http://localhost:3001/api/vouchers/redeem \
  -H "Content-Type: application/json" \
  -d '{
    "voucher": {
      "buyer": "0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5",
      "merchant": "0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5",
      "token": "0xc8b0B1f153220848954cbf466030C248C9142BB7",
      "amount": "100000000000000000000",
      "nonce": "0",
      "expiry": 1735689600
    },
    "signature": "0x..."
  }'
```

## ⚠️ Important Notes

1. **Never commit `.env`** - It contains your private key!
2. **Use testnet first** - Test thoroughly before mainnet
3. **Monitor logs** - Check `logs/` directory for issues
4. **Keep funded** - Relayer needs CELO for gas fees
5. **Register relayer** - Must be registered in RelayerRegistry

## 🐛 Troubleshooting

### "Relayer is not active"
Your relayer needs to be registered. Run this from the contracts directory:
```bash
cd ../contracts
npx hardhat console --network sepolia
const registry = await ethers.getContractAt("RelayerRegistry", "0x143F18D860AcC3cc4E1CA332970FDE15ee120337")
await registry.registerRelayer("YOUR_RELAYER_ADDRESS", 100)
```

### "Low balance warning"
Get testnet CELO from https://faucet.celo.org

### Connection errors
- Check `RPC_URL` in `.env`
- Verify contract addresses match your deployment
- Ensure network connectivity

## 📚 Next Steps

1. **Test with real vouchers** - Create and sign vouchers from your frontend
2. **Monitor performance** - Check logs and response times
3. **Add rate limiting** - Protect against abuse
4. **Set up monitoring** - Use health check endpoints
5. **Deploy to production** - Use PM2, Docker, or your preferred method

## 🎯 Production Checklist

- [ ] Environment variables configured
- [ ] Relayer registered and active
- [ ] Relayer wallet funded
- [ ] Health checks responding
- [ ] Logs directory created (`mkdir logs`)
- [ ] API key configured (optional but recommended)
- [ ] CORS configured for your domain
- [ ] Rate limiting added
- [ ] Monitoring/alerting set up
- [ ] Backup private key securely

## 📖 Full Documentation

See `README.md` for complete documentation including:
- Detailed API reference
- Security best practices
- Deployment guides
- Advanced configuration

---

**Need help?** Check the logs in `logs/combined.log` or `logs/error.log`


