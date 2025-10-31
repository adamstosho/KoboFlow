const { ethers } = require('ethers');

// Configuration
const RPC_URL = 'https://forno.celo-sepolia.celo-testnet.org';
const VOUCHER_REGISTRY_ADDRESS = '0xef48a44BeB47D35f6832d371aC64e4838bF1c5EA';
const RELAYER_ADDRESS = '0x1Be31A94361a391bBaFB2a4CCd704F57dc04d4bb';
const ADMIN_PRIVATE_KEY = '153519cb48c2a2f8dc94dc021b6ed2ccb1a391c54235f573a00dd1f08a42be0f';

// Contract ABI
const ABI = [
  "function grantRole(bytes32 role, address account) external",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function DEFAULT_ADMIN_ROLE() view returns (bytes32)"
];

async function main() {
  try {
    console.log('🔗 Connecting to Celo Sepolia...');
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(ADMIN_PRIVATE_KEY, provider);
    const contract = new ethers.Contract(VOUCHER_REGISTRY_ADDRESS, ABI, wallet);
    
    console.log('👤 Admin address:', wallet.address);
    console.log('🎯 Relayer address:', RELAYER_ADDRESS);
    console.log('📋 VoucherRegistry:', VOUCHER_REGISTRY_ADDRESS);
    
    // Check if admin has DEFAULT_ADMIN_ROLE
    console.log('\n🔍 Checking admin permissions...');
    const DEFAULT_ADMIN_ROLE = await contract.DEFAULT_ADMIN_ROLE();
    const isAdmin = await contract.hasRole(DEFAULT_ADMIN_ROLE, wallet.address);
    console.log('✅ Admin has DEFAULT_ADMIN_ROLE:', isAdmin);
    
    if (!isAdmin) {
      console.log('❌ Admin does not have DEFAULT_ADMIN_ROLE. Cannot grant roles.');
      return;
    }
    
    // Check if relayer already has RELAYER_ROLE
    console.log('\n🔍 Checking relayer role...');
    const RELAYER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("RELAYER_ROLE"));
    const alreadyHasRole = await contract.hasRole(RELAYER_ROLE, RELAYER_ADDRESS);
    console.log('✅ Relayer already has RELAYER_ROLE:', alreadyHasRole);
    
    if (alreadyHasRole) {
      console.log('🎉 Relayer already has the role! No action needed.');
      return;
    }
    
    // Grant the role
    console.log('\n🚀 Granting RELAYER_ROLE...');
    const tx = await contract.grantRole(RELAYER_ROLE, RELAYER_ADDRESS);
    console.log('📝 Transaction sent:', tx.hash);
    console.log('⏳ Waiting for confirmation...');
    
    const receipt = await tx.wait();
    console.log('✅ Transaction confirmed!');
    console.log('📊 Gas used:', receipt.gasUsed.toString());
    console.log('💰 Gas price:', ethers.formatUnits(receipt.gasPrice, 'gwei'), 'gwei');
    
    // Verify the role was granted
    console.log('\n🔍 Verifying role grant...');
    const hasRoleNow = await contract.hasRole(RELAYER_ROLE, RELAYER_ADDRESS);
    console.log('✅ Relayer now has RELAYER_ROLE:', hasRoleNow);
    
    if (hasRoleNow) {
      console.log('\n🎉 SUCCESS! Relayer role granted successfully!');
      console.log('🎯 Relayer can now process vouchers.');
    } else {
      console.log('\n❌ ERROR: Role grant verification failed.');
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.transaction) {
      console.error('Transaction:', error.transaction);
    }
  }
}

main();
