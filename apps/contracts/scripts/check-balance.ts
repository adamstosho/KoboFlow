import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Checking merchant escrow balance...");
  console.log("Deployer address:", deployer.address);

  // Get contract addresses from deployment
  const addresses = require("../deployments/celo-sepolia/MerchantEscrow.json");
  const merchantEscrow = await ethers.getContractAt("MerchantEscrow", addresses.address);
  
  // Get the latest deployed mock token
  const mockTokenAddress = "0x62f483e33D392D30c01712a4bAB67350E764d984"; // From last deployment
  const mockToken = await ethers.getContractAt("MockERC20", mockTokenAddress);
  
  console.log("Mock token address:", mockTokenAddress);
  
  // Check balances
  const merchantBalance = await merchantEscrow.balanceOf(deployer.address, mockTokenAddress);
  const tokenBalance = await mockToken.balanceOf(deployer.address);
  const escrowTokenBalance = await mockToken.balanceOf(merchantEscrow.target);
  
  console.log("Merchant escrow balance:", ethers.formatEther(merchantBalance), "cUSD");
  console.log("Deployer token balance:", ethers.formatEther(tokenBalance), "cUSD");
  console.log("Escrow contract token balance:", ethers.formatEther(escrowTokenBalance), "cUSD");
  
  // Check if token is allowed
  const isAllowed = await merchantEscrow.allowedTokens(mockTokenAddress);
  console.log("Token is allowed:", isAllowed);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

