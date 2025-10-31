import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("\n=================================================");
  console.log("📋 DEPLOYER INFORMATION");
  console.log("=================================================");
  console.log("Address:", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Balance:", ethers.formatEther(balance), "CELO");
  
  console.log("\n=================================================");
  console.log("📜 DEPLOYED CONTRACTS (Celo Sepolia)");
  console.log("=================================================");
  console.log("MerchantEscrow:    0xB4eF58Ae9969E2154589c829160805e48e17C312");
  console.log("RelayerRegistry:   0x143F18D860AcC3cc4E1CA332970FDE15ee120337");
  console.log("VoucherRegistry:   0x421cbc66233997Edf2A38d6065Bd928835a6966c");
  console.log("Aggregator:        0xC8c68d39B84BD2a8A59d8F0C1dD1B7eE8C8b111a");
  
  console.log("\n=================================================");
  console.log("🔗 BLOCK EXPLORER LINKS");
  console.log("=================================================");
  console.log("MerchantEscrow:    https://celo-sepolia.blockscout.com/address/0xB4eF58Ae9969E2154589c829160805e48e17C312");
  console.log("RelayerRegistry:   https://celo-sepolia.blockscout.com/address/0x143F18D860AcC3cc4E1CA332970FDE15ee120337");
  console.log("VoucherRegistry:   https://celo-sepolia.blockscout.com/address/0x421cbc66233997Edf2A38d6065Bd928835a6966c");
  console.log("Aggregator:        https://celo-sepolia.blockscout.com/address/0xC8c68d39B84BD2a8A59d8F0C1dD1B7eE8C8b111a");
  
  console.log("\n=================================================");
  console.log("💡 NEXT STEPS");
  console.log("=================================================");
  console.log("1. Get testnet funds from: https://faucet.celo.org");
  console.log("2. Update your .env file with the new contract addresses");
  console.log("3. Test the contracts with the deposit and redeem scripts");
  console.log("=================================================\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});


