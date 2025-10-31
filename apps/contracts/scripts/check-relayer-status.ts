import { ethers } from "hardhat";
import { RelayerRegistry } from "../typechain-types";

async function main() {
  console.log("🔍 Checking relayer status...");

  // Get the contract addresses from environment or use defaults
  const RELAYER_REGISTRY_ADDRESS = process.env.RELAYER_REGISTRY_ADDRESS || "0xDC296682d2940f03Db280723c388f8287CE69149";
  const RELAYER_PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY;

  if (!RELAYER_PRIVATE_KEY) {
    console.error("❌ RELAYER_PRIVATE_KEY environment variable is required");
    console.log("Please set RELAYER_PRIVATE_KEY to your relayer's private key");
    process.exit(1);
  }

  // Derive the relayer address from the private key
  const wallet = new ethers.Wallet(RELAYER_PRIVATE_KEY);
  const relayerAddress = wallet.address;

  console.log("📋 Configuration:");
  console.log(`  RelayerRegistry: ${RELAYER_REGISTRY_ADDRESS}`);
  console.log(`  Relayer Address: ${relayerAddress}`);

  // Connect to the RelayerRegistry contract
  const relayerRegistry = await ethers.getContractAt("RelayerRegistry", RELAYER_REGISTRY_ADDRESS) as RelayerRegistry;

  try {
    // Check relayer info
    const relayerInfo = await relayerRegistry.getRelayerInfo(relayerAddress);
    const isAllowed = await relayerRegistry.isRelayerAllowed(relayerAddress);
    
    console.log("\n📊 Relayer Status:");
    console.log(`  Registered: ${relayerInfo.registeredAt > 0 ? "✅ Yes" : "❌ No"}`);
    console.log(`  Active: ${relayerInfo.isActive ? "✅ Yes" : "❌ No"}`);
    console.log(`  Allowed: ${isAllowed ? "✅ Yes" : "❌ No"}`);
    console.log(`  Fee (bps): ${relayerInfo.feeBps}`);
    console.log(`  Registered at: ${relayerInfo.registeredAt > 0 ? new Date(Number(relayerInfo.registeredAt) * 1000).toISOString() : "N/A"}`);

    // Check who has admin role
    const ADMIN_ROLE = await relayerRegistry.ADMIN_ROLE();
    const [signer] = await ethers.getSigners();
    const hasAdminRole = await relayerRegistry.hasRole(ADMIN_ROLE, signer.address);
    
    console.log("\n👤 Admin Status:");
    console.log(`  Current signer: ${signer.address}`);
    console.log(`  Has ADMIN_ROLE: ${hasAdminRole ? "✅ Yes" : "❌ No"}`);

    if (!isAllowed) {
      console.log("\n💡 To fix this issue:");
      if (!relayerInfo.registeredAt) {
        console.log("  1. Run: RELAYER_ADDRESS=" + relayerAddress + " npx hardhat run scripts/register-relayer.ts --network celo-sepolia");
      } else if (!relayerInfo.isActive) {
        console.log("  1. Run: RELAYER_ADDRESS=" + relayerAddress + " npx hardhat run scripts/register-relayer.ts --network celo-sepolia");
        console.log("     (This will activate the relayer)");
      }
    } else {
      console.log("\n🎉 Relayer is properly registered and active!");
    }

  } catch (error: any) {
    console.error("❌ Error checking relayer status:", error.message);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



