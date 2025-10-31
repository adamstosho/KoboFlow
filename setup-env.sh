#!/bin/bash

# KoboFlow Environment Setup Script
echo "🚀 Setting up KoboFlow environment variables..."

# Create .env.local file
cat > apps/web/.env.local << 'EOF'
# KoboFlow Environment Variables

# Relayer Configuration
NEXT_PUBLIC_RELAYER_URL=http://localhost:3001
NEXT_PUBLIC_RELAYER_API_KEY=

# IPFS Configuration (Free Services)
# Storacha (formerly Web3.Storage) - 5GB free - Get token at https://console.storacha.network/
NEXT_PUBLIC_STORACHA_TOKEN=

# Pinata (1GB free) - Get keys at https://pinata.cloud/
NEXT_PUBLIC_PINATA_API_KEY=
NEXT_PUBLIC_PINATA_SECRET_KEY=

# Supabase (Free tier: 500MB DB, 50MB storage) - Get at https://supabase.com/
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# Optional: Local IPFS node (if running locally)
# NEXT_PUBLIC_LOCAL_IPFS_URL=http://localhost:5001
EOF

echo "✅ Created apps/web/.env.local"
echo ""
echo "📋 Next steps:"
echo "1. Get Storacha token: https://console.storacha.network/"
echo "2. Get Supabase credentials: https://supabase.com/"
echo "3. Edit apps/web/.env.local with your keys"
echo "4. Run: npm run dev"
