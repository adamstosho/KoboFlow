import { ethers } from "hardhat";

async function main() {
  console.log("\n🔍 Checking MerchantEscrow token allowances...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);

  // Contract addresses from deployment
  const MERCHANT_ESCROW_ADDRESS = "0xcE9FB42351d63ed72F4f204D3b313222adCFc5db";

  // cUSD address on Celo Sepolia
  const cUSD_ADDRESS = "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b";

  // Connect to MerchantEscrow contract
  const merchantEscrow = await ethers.getContractAt("MerchantEscrow", MERCHANT_ESCROW_ADDRESS);

  console.log("MerchantEscrow:", MERCHANT_ESCROW_ADDRESS);
  console.log("cUSD Address:", cUSD_ADDRESS);

  // Check contract state
  const isPaused = await merchantEscrow.paused();
  console.log("Contract paused:", isPaused);

  // Check if cUSD is allowed
  try {
    const isCUSDAllowed = await merchantEscrow.isTokenAllowed(cUSD_ADDRESS);
    console.log("cUSD is allowed:", isCUSDAllowed);
  } catch (error) {
    console.error("❌ Error checking if cUSD is allowed:", error.message);
    console.log("This suggests there might be an issue with the cUSD address or contract state.");
    return;
  }

  // If cUSD is already allowed, we're done
  if (isCUSDAllowed) {
    console.log("\n✅ cUSD is already in the allowed tokens list!");
    console.log("Users should be able to purchase products using cUSD vouchers.\n");
    return;
  }

  console.log("\n⚠️ cUSD is NOT in the allowed tokens list.");
  console.log("Attempting to add cUSD...\n");

  // Check if the deployer has ADMIN_ROLE
  const ADMIN_ROLE = await merchantEscrow.ADMIN_ROLE();
  const hasAdminRole = await merchantEscrow.hasRole(ADMIN_ROLE, deployer.address);
  console.log("Has ADMIN_ROLE:", hasAdminRole);

  if (!hasAdminRole) {
    console.error("❌ Account does not have ADMIN_ROLE. Cannot add tokens to allowed list.");
    console.log("Please run this script with the deployer account that has ADMIN_ROLE.");
    return;
  }

  console.log("\n✅ Diagnostic complete.");
  console.log("If cUSD is not allowed, the contract admin needs to add it using:");
  console.log(`merchantEscrow.addAllowedToken("${cUSD_ADDRESS}")`);
}

main().catch((error) => {
  console.error("\n❌ Script failed:", error.message || error);
  process.exitCode = 1;
});
