import { ethers } from "hardhat";

async function main() {
  const [deployer, buyer, merchant, relayer] = await ethers.getSigners();
  console.log("Redeeming voucher with the account:", deployer.address);

  // Get deployed contract addresses
  const VoucherRegistryAddresses = require("../deployments/celo-sepolia/VoucherRegistry.json");
  const MockERC20Addresses = require("../deployments/celo-sepolia/MockERC20.json");

  const voucherRegistry = await ethers.getContractAt("VoucherRegistry", VoucherRegistryAddresses.address);
  const mockToken = await ethers.getContractAt("MockERC20", MockERC20Addresses.address);

  // Example: Redeem a voucher
  const voucher = {
    buyer: buyer.address,
    merchant: merchant.address,
    token: mockToken.target,
    amount: ethers.parseEther("100"),
    nonce: 0,
    expiry: Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
  };

  // Sign the voucher
  const domain = {
    name: "KoboFlow",
    version: "1",
    chainId: await ethers.provider.getNetwork().then(n => n.chainId),
    verifyingContract: voucherRegistry.target
  };

  const types = {
    Voucher: [
      { name: "buyer", type: "address" },
      { name: "merchant", type: "address" },
      { name: "token", type: "address" },
      { name: "amount", type: "uint256" },
      { name: "nonce", type: "uint256" },
      { name: "expiry", type: "uint256" }
    ]
  };

  const signature = await buyer.signTypedData(domain, types, voucher);

  console.log("Redeeming voucher...");
  const tx = await voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address);
  await tx.wait();

  console.log("Voucher redeemed successfully!");
  console.log(`Transaction hash: ${tx.hash}`);
  console.log(`Redeemed ${ethers.formatEther(voucher.amount)} tokens for merchant ${voucher.merchant}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});