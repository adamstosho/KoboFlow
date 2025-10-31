# 🚨 **IMPORTANT: Environment Setup Before GitHub Push**

## ⚠️ **CRITICAL SECURITY STEP**

**DO NOT push to GitHub until you complete this step!**

### **🔴 Issue Found:**
Your current environment files contain **REAL API keys and private keys** that must be removed before pushing to GitHub:

- `apps/relayer/.env` contains real API keys
- `apps/web/.env.local` contains real API keys

### **✅ What to Do:**

#### **Step 1: Clean Environment Files**
```bash
# Remove sensitive environment files (they're already in .gitignore)
rm apps/relayer/.env
rm apps/web/.env.local
```

#### **Step 2: Create Template Files**
```bash
# Create example files with placeholders
cp production-env-template.txt .env.example
```

#### **Step 3: Update .gitignore (if needed)**
Your `.gitignore` already includes:
```
.env
.env.local
.env.*
```

#### **Step 4: Create Local Setup**
```bash
# Create your personal environment files locally (after cloning)
cp .env.example apps/web/.env.local
cp .env.example apps/relayer/.env

# Then edit with your actual keys (NEVER commit these!)
```

### **📝 Environment Variables Template:**

#### **For `apps/web/.env.local`:**
```bash
# Frontend Environment Variables
NEXT_PUBLIC_RELAYER_URL=http://localhost:3001
NEXT_PUBLIC_RELAYER_API_KEY=your-api-key-here
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_STORACHA_TOKEN=your-storacha-token-here
NEXT_PUBLIC_PINATA_API_KEY=your-pinata-api-key-here
NEXT_PUBLIC_PINATA_SECRET_KEY=your-pinata-secret-here
```

#### **For `apps/relayer/.env`:**
```bash
# Backend Environment Variables
PORT=3001
NODE_ENV=development
CHAIN_ID=11142220
RPC_URL=https://alfajores-forno.celo-testnet.org
VOUCHER_REGISTRY_ADDRESS=0xef48a44BeB47D35f6832d371aC64e4838bF1c5EA
MERCHANT_ESCROW_ADDRESS=0xcE9FB42351d63ed72F4f204D3b313222adCFc5db
RELAYER_REGISTRY_ADDRESS=0xDC296682d2940f03Db280723c388f8287CE69149
AGGREGATOR_ADDRESS=0xbEE0B21753De348408711782f139a11e9B7199BE
RELAYER_PRIVATE_KEY=0x0000000000000000000000000000000000000000000000000000000000000000
RELAYER_FEE_BPS=100
API_KEY=your-api-key-here
```

### **🧪 Testing Checklist:**

#### **Before Pushing:**
- [ ] ✅ Remove all `.env` files with real secrets
- [ ] ✅ Test app works with placeholder values
- [ ] ✅ Run `npm run type-check` - passes
- [ ] ✅ Run `npm run lint` - passes
- [ ] ✅ All dependencies properly declared
- [ ] ✅ README.md updated with setup instructions
- [ ] ✅ License file added (optional but recommended)

#### **After Pushing:**
- [ ] ✅ Clone fresh copy from GitHub
- [ ] ✅ Follow setup instructions in README
- [ ] ✅ App works with proper environment variables
- [ ] ✅ No sensitive data leaked

### **🚀 Deployment Ready:**

#### **For Vercel/Netlify:**
```bash
# Set these environment variables in your hosting platform:
NEXT_PUBLIC_RELAYER_URL=https://your-relayer-url
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# ... other public variables
```

#### **For Railway/Render:**
```bash
# Set these for your backend:
RELAYER_PRIVATE_KEY=your-real-private-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
API_KEY=your-real-api-key
# ... other server variables
```

### **🔒 Security Best Practices:**

1. **Never commit private keys** - even test ones
2. **Use environment variables** for all secrets
3. **Rotate API keys** after exposing them (even accidentally)
4. **Use .env files** locally, platform environment variables in production
5. **Audit dependencies** for vulnerabilities before pushing

### **📋 README Setup Instructions:**

Add this to your README.md:

```markdown
## 🚀 Quick Start

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/koboflow.git
   cd koboflow
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Set up environment variables:**
   ```bash
   # Copy environment templates
   cp production-env-template.txt .env.example

   # Create your environment files
   cp .env.example apps/web/.env.local
   cp .env.example apps/relayer/.env

   # Edit with your actual keys (see ENVIRONMENT-SETUP.md)
   ```

4. **Run the application:**
   ```bash
   ./start-all.sh
   # OR manually:
   # Terminal 1: cd apps/relayer && npm run dev
   # Terminal 2: cd apps/web && npm run dev
   ```

5. **Open your browser:**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001

## 🔐 Environment Variables

See `ENVIRONMENT-SETUP.md` for detailed environment configuration.
```

---

## 🎯 **Ready to Push?**

**Only push after completing ALL security steps above!**

```bash
# Final check
git status  # Should show no sensitive files
git add .
git commit -m "Initial commit: KoboFlow marketplace"
git push origin main
```

**Remember: It's better to be safe than sorry with API keys and private keys!** 🔐🚀
