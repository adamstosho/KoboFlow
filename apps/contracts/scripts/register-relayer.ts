import { ethers } from "hardhat";
import { RelayerRegistry } from "../typechain-types";

async function main() {
  console.log("🔧 Registering relayer in RelayerRegistry...");

  // Get the contract addresses from environment or use defaults
  const RELAYER_REGISTRY_ADDRESS = process.env.RELAYER_REGISTRY_ADDRESS || "0xDC296682d2940f03Db280723c388f8287CE69149";
  const RELAYER_ADDRESS = process.env.RELAYER_ADDRESS;
  const RELAYER_FEE_BPS = process.env.RELAYER_FEE_BPS || "100"; // 1% fee

  if (!RELAYER_ADDRESS) {
    console.error("❌ RELAYER_ADDRESS environment variable is required");
    console.log("Please set RELAYER_ADDRESS to your relayer's wallet address");
    process.exit(1);
  }

  console.log("📋 Configuration:");
  console.log(`  RelayerRegistry: ${RELAYER_REGISTRY_ADDRESS}`);
  console.log(`  Relayer Address: ${RELAYER_ADDRESS}`);
  console.log(`  Fee (bps): ${RELAYER_FEE_BPS}`);

  // Get the signer (should be admin)
  const [signer] = await ethers.getSigners();
  console.log(`  Signer: ${signer.address}`);

  // Connect to the RelayerRegistry contract
  const relayerRegistry = await ethers.getContractAt("RelayerRegistry", RELAYER_REGISTRY_ADDRESS) as RelayerRegistry;

  try {
    // Check if relayer is already registered
    const relayerInfo = await relayerRegistry.getRelayerInfo(RELAYER_ADDRESS);
    console.log("📊 Current relayer status:");
    console.log(`  Registered: ${relayerInfo.registeredAt > 0 ? "Yes" : "No"}`);
    console.log(`  Active: ${relayerInfo.isActive}`);
    console.log(`  Fee (bps): ${relayerInfo.feeBps}`);
    console.log(`  Registered at: ${new Date(Number(relayerInfo.registeredAt) * 1000).toISOString()}`);

    if (relayerInfo.registeredAt > 0) {
      console.log("✅ Relayer is already registered!");
      
      if (!relayerInfo.isActive) {
        console.log("⚠️  Relayer is registered but not active. Activating...");
        const tx = await relayerRegistry.activateRelayer(RELAYER_ADDRESS);
        await tx.wait();
        console.log("✅ Relayer activated!");
      }
    } else {
      console.log("📝 Registering new relayer...");
      
      // Register the relayer
      const tx = await relayerRegistry.registerRelayer(RELAYER_ADDRESS, RELAYER_FEE_BPS);
      console.log(`⏳ Transaction submitted: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ Relayer registered! Gas used: ${receipt?.gasUsed.toString()}`);
    }

    // Verify the registration
    const finalInfo = await relayerRegistry.getRelayerInfo(RELAYER_ADDRESS);
    const isAllowed = await relayerRegistry.isRelayerAllowed(RELAYER_ADDRESS);
    
    console.log("\n🎉 Final Status:");
    console.log(`  Registered: ${finalInfo.registeredAt > 0 ? "Yes" : "No"}`);
    console.log(`  Active: ${finalInfo.isActive}`);
    console.log(`  Allowed: ${isAllowed}`);
    console.log(`  Fee (bps): ${finalInfo.feeBps}`);

  } catch (error: any) {
    console.error("❌ Error registering relayer:", error.message);
    
    if (error.message.includes("AccessControlUnauthorizedAccount")) {
      console.log("\n💡 Solution: You need to use an account with ADMIN_ROLE to register relayers.");
      console.log("   The deployer account should have this role by default.");
    } else if (error.message.includes("RelayerAlreadyExists")) {
      console.log("\n💡 Solution: Relayer is already registered. Use updateRelayer() to modify settings.");
    }
    
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



