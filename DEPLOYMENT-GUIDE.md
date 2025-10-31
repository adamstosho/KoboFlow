# 🚀 KoboFlow Production Deployment Guide

## 🎯 **Recommended Platform: Vercel + Railway**

### Why This Combo?
- **Vercel**: Best for Next.js (your frontend)
- **Railway**: Best for Node.js backends (your relayer)
- **Supabase**: Already configured for database
- **IPFS**: Already configured for file storage

---

## 📋 **Prerequisites**

### 1. **Get API Keys & Services**
```bash
# Required Services (All have free tiers!)
- Supabase: https://supabase.com/ (500MB DB, 50MB storage free)
- Storacha IPFS: https://console.storacha.network/ (5GB free)
- Railway: https://railway.app/ (Free tier available)
- Vercel: https://vercel.com/ (Free tier available)
```

### 2. **Environment Variables Setup**
Copy the template from `production-env-template.txt` and fill in your keys:

```bash
# Get these from your service providers:
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJxxxxx (for Railway backend)
NEXT_PUBLIC_STORACHA_TOKEN=eyJxxxxx
```

---

## 🛠️ **Deployment Steps**

### **Step 1: Deploy Backend (Railway)**

1. **Create Railway Account** → https://railway.app/
2. **New Project** → "Deploy from GitHub"
3. **Connect Repository** → Select your KoboFlow repo
4. **Configure Build Settings**:
   ```bash
   Build Command: cd apps/relayer && npm run build
   Start Command: npm start
   Root Directory: apps/relayer
   ```
5. **Add Environment Variables**:
   ```
   RELAYER_PORT=3001
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   REDIS_URL=redis://your-redis-url
   RELAYER_API_KEY=your-relayer-api-key
   CHAIN_ID=11142220
   ```
6. **Deploy** → Your relayer will be live at `https://your-project.up.railway.app`

### **Step 2: Deploy Frontend (Vercel)**

1. **Create Vercel Account** → https://vercel.com/
2. **New Project** → Import your GitHub repo
3. **Configure Build Settings**:
   ```bash
   Framework Preset: Next.js
   Root Directory: apps/web
   Build Command: npm run build
   Output Directory: .next
   ```
4. **Add Environment Variables**:
   ```
   NEXT_PUBLIC_RELAYER_URL=https://your-railway-url.up.railway.app
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_STORACHA_TOKEN=your-storacha-token
   NEXT_PUBLIC_PINATA_API_KEY=your-pinata-key
   NEXT_PUBLIC_PINATA_SECRET_KEY=your-pinata-secret
   ```
5. **Deploy** → Your app will be live at `https://your-project.vercel.app`

---

## 🔧 **Alternative Deployment Options**

### **Option 2: Render (Easier Single-Platform)**

1. **Create Render Account** → https://render.com/
2. **Deploy Web Service** (Frontend):
   - Connect GitHub repo
   - Runtime: Node
   - Build Command: `cd apps/web && npm install && npm run build`
   - Start Command: `npm start`
   - Root Directory: `apps/web`
3. **Deploy Web Service** (Backend):
   - Same repo, different service
   - Root Directory: `apps/relayer`
   - Build Command: `npm run build`
   - Start Command: `npm start`

### **Option 3: Railway (Everything in One Place)**

1. **Deploy Frontend**:
   - Root Directory: `apps/web`
   - Build Command: `npm run build`
   - Start Command: `npm start`
2. **Deploy Backend** (separate service):
   - Root Directory: `apps/relayer`
   - Same environment variables

### **Option 4: DigitalOcean App Platform**

1. **Create DO Account** → https://cloud.digitalocean.com/
2. **App Spec Configuration**:
   ```yaml
   services:
   - name: koboflow-frontend
     source_dir: apps/web
     github: your-repo
     run_command: npm start
   - name: koboflow-relayer
     source_dir: apps/relayer
     github: your-repo
     run_command: npm start
   ```

---

## 🔒 **Security Checklist**

### **Before Going Live**:
- [ ] **HTTPS**: All platforms provide automatic SSL
- [ ] **Environment Variables**: Never commit secrets to code
- [ ] **API Keys**: Rotate any accidentally exposed keys
- [ ] **Supabase RLS**: Enable Row Level Security
- [ ] **IPFS Keys**: Use restricted access tokens
- [ ] **Domain**: Custom domain (optional but recommended)

### **Post-Deployment Testing**:
1. **Wallet Connection**: Test MetaMask/WalletConnect
2. **Product Creation**: Upload images, create products
3. **Payment Flow**: Test cUSD transfers
4. **Dashboard**: Check merchant/user analytics
5. **IPFS Upload**: Verify image storage

---

## 🌐 **Domain Setup (Optional)**

### **Vercel Custom Domain**:
1. **Project Settings** → Domains
2. **Add Domain** → `yourdomain.com`
3. **Update DNS** → Point to Vercel nameservers

### **Railway Custom Domain**:
1. **Service Settings** → Networking
2. **Custom Domain** → Add your domain
3. **Update DNS** → CNAME record

---

## 📊 **Cost Comparison**

| Platform | Free Tier | Paid Plan | Best For |
|----------|-----------|-----------|----------|
| **Vercel** | 100GB bandwidth | $20/month | Next.js frontend |
| **Railway** | 512MB RAM | $5/month | Node.js backend |
| **Render** | 750 hours/month | $7/month | Full-stack apps |
| **Supabase** | 500MB DB | $25/month | Database |

**Total Monthly Cost**: ~$32/month for production-ready setup

---

## 🚨 **Common Issues & Fixes**

### **Build Failures**:
```bash
# If Next.js build fails:
cd apps/web
npm run type-check
npm run lint
```

### **Environment Variables**:
- Always use `NEXT_PUBLIC_` prefix for client-side vars
- Never commit `.env` files
- Test locally first: `cp .env.local .env.test`

### **Database Connection**:
```bash
# Test Supabase connection:
cd apps/web
npm run dev
# Check browser console for Supabase errors
```

### **IPFS Upload Issues**:
- Verify your Storacha token has write permissions
- Check file size limits (max 10MB configured)
- Test with small files first

---

## 📞 **Support & Monitoring**

### **Logs & Debugging**:
- **Vercel**: Dashboard → Functions → Logs
- **Railway**: Service → Deployments → Logs
- **Supabase**: Dashboard → Logs → API/PostgreSQL

### **Performance Monitoring**:
- **Vercel Analytics**: Built-in performance metrics
- **Supabase**: Query performance insights
- **Railway**: Resource usage monitoring

---

## 🎉 **You're Live!**

After deployment:
1. **Update DNS** (if using custom domain)
2. **Test all features** thoroughly
3. **Share your marketplace** with users!
4. **Monitor performance** and scale as needed

**Your KoboFlow marketplace is now live and ready for users! 🚀**
