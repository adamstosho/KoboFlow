#!/bin/bash

# KoboFlow Relayer API Test Script
# This script tests all the relayer API endpoints

BASE_URL="http://localhost:3001"
API_KEY="your_api_key_here"  # Update if you set an API_KEY in .env

echo "🧪 Testing KoboFlow Relayer API"
echo "================================"
echo ""

# Test 1: Basic Health Check
echo "📍 Test 1: Basic Health Check"
echo "GET $BASE_URL/api/health"
curl -s $BASE_URL/api/health | jq .
echo ""
echo ""

# Test 2: Detailed Health Check
echo "📍 Test 2: Detailed Health Check"
echo "GET $BASE_URL/api/health/detailed"
curl -s $BASE_URL/api/health/detailed | jq .
echo ""
echo ""

# Test 3: Liveness Probe
echo "📍 Test 3: Liveness Probe"
echo "GET $BASE_URL/api/health/live"
curl -s $BASE_URL/api/health/live | jq .
echo ""
echo ""

# Test 4: Readiness Probe
echo "📍 Test 4: Readiness Probe"
echo "GET $BASE_URL/api/health/ready"
curl -s $BASE_URL/api/health/ready | jq .
echo ""
echo ""

# Test 5: Root Endpoint
echo "📍 Test 5: Root Endpoint"
echo "GET $BASE_URL/"
curl -s $BASE_URL/ | jq .
echo ""
echo ""

# Test 6: Voucher Status Check (example)
echo "📍 Test 6: Voucher Status Check"
echo "GET $BASE_URL/api/vouchers/status/0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5/0"
curl -s "$BASE_URL/api/vouchers/status/0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5/0" | jq .
echo ""
echo ""

echo "✅ API Tests Complete!"
echo ""
echo "💡 To test voucher redemption, you need a signed voucher from your frontend."
echo "   Example:"
echo '   curl -X POST '"$BASE_URL"'/api/vouchers/redeem \'
echo '     -H "Content-Type: application/json" \'
if [ "$API_KEY" != "your_api_key_here" ]; then
  echo '     -H "X-API-Key: '"$API_KEY"'" \'
fi
echo '     -d '"'"'{'
echo '       "voucher": {'
echo '         "buyer": "0x...",  '
echo '         "merchant": "0x...",'
echo '         "token": "0x...",'
echo '         "amount": "100000000000000000000",'
echo '         "nonce": "0",'
echo '         "expiry": 1735689600'
echo '       },'
echo '       "signature": "0x..."'
echo '     }'"'"
echo ""


