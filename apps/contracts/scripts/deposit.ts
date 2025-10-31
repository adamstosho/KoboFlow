import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Get deployed contract addresses
  const MerchantEscrowAddresses = require("../deployments/celo-sepolia/MerchantEscrow.json");
  const MockERC20Addresses = require("../deployments/celo-sepolia/MockERC20.json");

  const merchantEscrow = await ethers.getContractAt("MerchantEscrow", MerchantEscrowAddresses.address);
  const mockToken = await ethers.getContractAt("MockERC20", MockERC20Addresses.address);

  // Example: Buyer deposits cUSD to escrow for a merchant
  const merchantAddress = "0x1234567890123456789012345678901234567890"; // Replace with actual merchant address
  const depositAmount = ethers.parseEther("100"); // 100 cUSD

  console.log("Approving token transfer...");
  await mockToken.approve(merchantEscrow.target, depositAmount);

  console.log("Depositing to escrow...");
  const tx = await merchantEscrow.deposit(merchantAddress, mockToken.target, depositAmount);
  await tx.wait();

  console.log("Deposit successful!");
  console.log(`Transaction hash: ${tx.hash}`);
  console.log(`Deposited ${ethers.formatEther(depositAmount)} tokens for merchant ${merchantAddress}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});