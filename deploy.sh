#!/bin/bash

# 🚀 KoboFlow Production Deployment Script
# This script helps you deploy KoboFlow to production

set -e

echo "🚀 KoboFlow Production Deployment Script"
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."

    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi

    if ! command -v pnpm &> /dev/null; then
        print_warning "PNPM not found. Installing PNPM..."
        npm install -g pnpm
    fi

    print_success "Dependencies check passed!"
}

# Setup production environment
setup_environment() {
    print_status "Setting up production environment..."

    if [ ! -f "production-env-template.txt" ]; then
        print_error "production-env-template.txt not found!"
        exit 1
    fi

    print_warning "Please ensure you have these services set up:"
    echo "  - Supabase: https://supabase.com/"
    echo "  - Storacha IPFS: https://console.storacha.network/"
    echo "  - Railway/Vercel accounts"
    echo ""

    read -p "Do you have all API keys ready? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Please get your API keys first, then run this script again."
        echo "Check production-env-template.txt for required keys."
        exit 0
    fi

    print_success "Environment setup complete!"
}

# Build the project
build_project() {
    print_status "Building KoboFlow..."

    # Install dependencies
    print_status "Installing dependencies..."
    pnpm install

    # Type check
    print_status "Running type checks..."
    cd apps/web && pnpm type-check
    cd ../..

    # Build frontend
    print_status "Building frontend..."
    cd apps/web && pnpm build
    cd ../..

    # Build relayer
    print_status "Building relayer..."
    cd apps/relayer && pnpm build
    cd ../..

    print_success "Build completed successfully!"
}

# Test build locally
test_locally() {
    print_status "Testing build locally..."

    print_warning "Please test your application locally before deploying:"
    echo "  1. Run: pnpm dev"
    echo "  2. Open http://localhost:3000"
    echo "  3. Test wallet connection, product creation, and payments"
    echo "  4. Check browser console for errors"
    echo ""

    read -p "Have you tested locally and everything works? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Please test locally first, then run this script again."
        exit 0
    fi
}

# Deployment instructions
show_deployment_steps() {
    print_success "Ready for deployment!"
    echo ""
    print_status "Follow these steps to deploy:"
    echo ""
    echo "1. 🌐 Deploy Backend to Railway:"
    echo "   - Go to: https://railway.app/"
    echo "   - New Project → Deploy from GitHub"
    echo "   - Select this repository"
    echo "   - Root Directory: apps/relayer"
    echo "   - Build Command: npm run build"
    echo "   - Start Command: npm start"
    echo "   - Add environment variables from production-env-template.txt"
    echo ""

    echo "2. 🎨 Deploy Frontend to Vercel:"
    echo "   - Go to: https://vercel.com/"
    echo "   - New Project → Import GitHub repo"
    echo "   - Root Directory: apps/web"
    echo "   - Framework Preset: Next.js"
    echo "   - Add environment variables from production-env-template.txt"
    echo "   - Update NEXT_PUBLIC_RELAYER_URL to your Railway backend URL"
    echo ""

    echo "3. 🔒 Security Checklist:"
    echo "   - HTTPS is automatic on both platforms"
    echo "   - Environment variables are encrypted"
    echo "   - Never commit .env files"
    echo "   - Rotate any accidentally exposed keys"
    echo ""

    echo "4. 🧪 Post-Deployment Testing:"
    echo "   - Wallet connection works"
    echo "   - Product creation with images"
    echo "   - Payment processing"
    echo "   - Dashboard analytics"
    echo ""

    print_success "Check DEPLOYMENT-GUIDE.md for detailed instructions!"
}

# Main script
main() {
    echo "🚀 Welcome to KoboFlow Production Deployment!"
    echo ""

    check_dependencies
    setup_environment
    build_project
    test_locally
    show_deployment_steps

    print_success "KoboFlow is ready for production deployment! 🎉"
    echo ""
    echo "Need help? Check:"
    echo "  - DEPLOYMENT-GUIDE.md (comprehensive guide)"
    echo "  - production-env-template.txt (environment variables)"
    echo "  - vercel.json (Vercel configuration)"
}

# Run main function
main "$@"
