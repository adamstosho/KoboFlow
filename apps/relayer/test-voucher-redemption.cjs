const { ethers } = require('ethers');

// Configuration
const RPC_URL = 'https://forno.celo-sepolia.celo-testnet.org';
const VOUCHER_REGISTRY_ADDRESS = '0x421cbc66233997Edf2A38d6065Bd928835a6966c';
const RELAYER_URL = 'http://localhost:3001';

// Test addresses (using the deployer as buyer and a test merchant)
const BUYER_PRIVATE_KEY = '153519cb48c2a2f8dc94dc021b6ed2ccb1a391c54235f573a00dd1f08a42be0f';
const MERCHANT_ADDRESS = '0x1234567890123456789012345678901234567890'; // Test merchant
const RELAYER_ADDRESS = '0x1Be31A94361a391bBaFB2a4CCd704F57dc04d4bb';
const TOKEN_ADDRESS = '0xF194afDf50B03e69Bd7D057c1Aa9e10c9954E4C9'; // CELO token on Celo Sepolia

// Contract ABI
const VOUCHER_REGISTRY_ABI = [
  "function getNextNonce(address buyer) view returns (uint256)",
  "function redeemVoucher(tuple(address buyer, address merchant, uint256 amount, uint256 nonce, uint256 deadline, bytes signature) voucher) external"
];

// EIP-712 Domain and Types
const DOMAIN = {
  name: "KoboFlow",
  version: "1",
  chainId: 11142220, // Celo Sepolia
  verifyingContract: VOUCHER_REGISTRY_ADDRESS
};

const TYPES = {
  Voucher: [
    { name: "buyer", type: "address" },
    { name: "merchant", type: "address" },
    { name: "token", type: "address" },
    { name: "amount", type: "uint256" },
    { name: "nonce", type: "uint256" },
    { name: "expiry", type: "uint256" }
  ]
};

async function createAndSignVoucher(buyerWallet, merchantAddress, amount, nonce, tokenAddress) {
  const expiry = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
  
  const voucher = {
    buyer: buyerWallet.address,
    merchant: merchantAddress,
    token: tokenAddress,
    amount: ethers.parseEther(amount.toString()).toString(),
    nonce: nonce.toString(),
    expiry: expiry
  };
  
  console.log('📝 Creating voucher:', {
    buyer: voucher.buyer,
    merchant: voucher.merchant,
    token: voucher.token,
    amount: ethers.formatEther(voucher.amount) + ' CELO',
    nonce: voucher.nonce,
    expiry: new Date(voucher.expiry * 1000).toISOString()
  });
  
  // Convert back to BigInt for signing
  const voucherForSigning = {
    buyer: voucher.buyer,
    merchant: voucher.merchant,
    token: voucher.token,
    amount: BigInt(voucher.amount),
    nonce: BigInt(voucher.nonce),
    expiry: voucher.expiry
  };
  
  const signature = await buyerWallet.signTypedData(DOMAIN, TYPES, voucherForSigning);
  console.log('✍️ Signature created:', signature);
  
  return {
    voucher: voucher,
    signature: signature
  };
}

async function testVoucherRedemption() {
  try {
    console.log('🔗 Connecting to Celo Sepolia...');
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const buyerWallet = new ethers.Wallet(BUYER_PRIVATE_KEY, provider);
    
    console.log('👤 Buyer address:', buyerWallet.address);
    console.log('🏪 Merchant address:', MERCHANT_ADDRESS);
    console.log('🎯 Relayer address:', RELAYER_ADDRESS);
    
    // Check buyer balance
    const balance = await provider.getBalance(buyerWallet.address);
    console.log('💰 Buyer balance:', ethers.formatEther(balance), 'CELO');
    
    if (balance < ethers.parseEther('0.01')) {
      console.log('❌ Insufficient balance for testing. Need at least 0.01 CELO.');
      return;
    }
    
    // Get next nonce
    console.log('\n🔍 Getting next nonce...');
    const contract = new ethers.Contract(VOUCHER_REGISTRY_ADDRESS, VOUCHER_REGISTRY_ABI, provider);
    const nonce = await contract.getNextNonce(buyerWallet.address);
    console.log('📊 Next nonce:', nonce.toString());
    
    // Create and sign voucher
    console.log('\n✍️ Creating and signing voucher...');
    const voucherData = await createAndSignVoucher(buyerWallet, MERCHANT_ADDRESS, 0.001, nonce, TOKEN_ADDRESS);
    
    // Submit to relayer
    console.log('\n🚀 Submitting voucher to relayer...');
    const response = await fetch(`${RELAYER_URL}/api/vouchers/redeem`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': '1f38583d30bca2782e20222aa67af50dbceacfef08dd85c2904777d9662a9022'
      },
      body: JSON.stringify(voucherData)
    });
    
    const result = await response.json();
    console.log('📋 Relayer response:', result);
    
    if (result.success) {
      console.log('\n🎉 SUCCESS! Voucher redeemed successfully!');
      console.log('📝 Transaction hash:', result.transactionHash);
    } else {
      console.log('\n❌ FAILED! Voucher redemption failed.');
      console.log('❌ Error:', result.error);
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

// Check if fetch is available (Node.js 18+)
if (typeof fetch === 'undefined') {
  console.log('❌ This script requires Node.js 18+ with fetch support.');
  console.log('💡 Try: node --version');
  process.exit(1);
}

testVoucherRedemption();
