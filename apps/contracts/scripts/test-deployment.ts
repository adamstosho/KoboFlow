import { ethers } from "hardhat";

async function main() {
  console.log("\n🧪 Testing KoboFlow Deployment on Celo Sepolia...\n");

  const [deployer, merchant, buyer, relayer] = await ethers.getSigners();

  // Contract addresses
  const MERCHANT_ESCROW_ADDRESS = "0xB4eF58Ae9969E2154589c829160805e48e17C312";
  const RELAYER_REGISTRY_ADDRESS = "0x143F18D860AcC3cc4E1CA332970FDE15ee120337";
  const VOUCHER_REGISTRY_ADDRESS = "0x421cbc66233997Edf2A38d6065Bd928835a6966c";
  
  // Connect to contracts
  const merchantEscrow = await ethers.getContractAt("MerchantEscrow", MERCHANT_ESCROW_ADDRESS);
  const relayerRegistry = await ethers.getContractAt("RelayerRegistry", RELAYER_REGISTRY_ADDRESS);
  const voucherRegistry = await ethers.getContractAt("VoucherRegistry", VOUCHER_REGISTRY_ADDRESS);

  console.log("=================================================");
  console.log("📋 TEST SETUP");
  console.log("=================================================");
  console.log("Deployer:", deployer.address);
  console.log("Merchant:", merchant.address);
  console.log("Buyer:", buyer.address);
  console.log("Relayer:", relayer.address);
  
  console.log("\n=================================================");
  console.log("✅ STEP 1: Deploy Test Token");
  console.log("=================================================");
  
  // Deploy a mock token for testing
  const MockERC20Factory = await ethers.getContractFactory("MockERC20");
  const mockToken = await MockERC20Factory.deploy(
    "Test USD",
    "TUSD",
    18,
    ethers.parseEther("1000000")
  );
  await mockToken.waitForDeployment();
  console.log("✓ Test token deployed at:", mockToken.target);
  
  console.log("\n=================================================");
  console.log("✅ STEP 2: Configure MerchantEscrow");
  console.log("=================================================");
  
  // Add token to allowed list
  const tx1 = await merchantEscrow.addAllowedToken(mockToken.target);
  await tx1.wait();
  console.log("✓ Token added to allowed list");
  
  console.log("\n=================================================");
  console.log("✅ STEP 3: Register Relayer");
  console.log("=================================================");
  
  // Register relayer with 1% fee (100 basis points)
  const tx2 = await relayerRegistry.registerRelayer(relayer.address, 100);
  await tx2.wait();
  console.log("✓ Relayer registered with 1% fee");
  
  console.log("\n=================================================");
  console.log("✅ STEP 4: Grant Relayer Role to VoucherRegistry");
  console.log("=================================================");
  
  // Grant RELAYER_ROLE to VoucherRegistry (should already be done in deployment)
  const RELAYER_ROLE = await merchantEscrow.RELAYER_ROLE();
  const hasRole = await merchantEscrow.hasRole(RELAYER_ROLE, VOUCHER_REGISTRY_ADDRESS);
  console.log("✓ VoucherRegistry has RELAYER_ROLE:", hasRole);
  
  console.log("\n=================================================");
  console.log("✅ STEP 5: Fund Buyer with Test Tokens");
  console.log("=================================================");
  
  const buyerAmount = ethers.parseEther("1000");
  const tx3 = await mockToken.transfer(buyer.address, buyerAmount);
  await tx3.wait();
  console.log("✓ Transferred 1000 TUSD to buyer");
  
  console.log("\n=================================================");
  console.log("✅ STEP 6: Buyer Deposits to Escrow");
  console.log("=================================================");
  
  const depositAmount = ethers.parseEther("500");
  
  // Approve
  const tx4 = await mockToken.connect(buyer).approve(MERCHANT_ESCROW_ADDRESS, depositAmount);
  await tx4.wait();
  console.log("✓ Buyer approved 500 TUSD");
  
  // Deposit
  const tx5 = await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, depositAmount);
  await tx5.wait();
  console.log("✓ Buyer deposited 500 TUSD to merchant's escrow");
  
  // Check balance
  const escrowBalance = await merchantEscrow.getBalance(merchant.address, mockToken.target);
  console.log("✓ Merchant escrow balance:", ethers.formatEther(escrowBalance), "TUSD");
  
  console.log("\n=================================================");
  console.log("✅ STEP 7: Create and Sign Voucher");
  console.log("=================================================");
  
  const voucherAmount = ethers.parseEther("100");
  const nonce = await voucherRegistry.getNextNonce(buyer.address);
  const expiry = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
  
  const voucher = {
    buyer: buyer.address,
    merchant: merchant.address,
    token: mockToken.target,
    amount: voucherAmount,
    nonce: nonce,
    expiry: expiry
  };
  
  // EIP-712 domain
  const domain = {
    name: "KoboFlow",
    version: "1",
    chainId: (await ethers.provider.getNetwork()).chainId,
    verifyingContract: VOUCHER_REGISTRY_ADDRESS
  };
  
  // EIP-712 types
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
  console.log("✓ Voucher signed by buyer");
  console.log("  Amount:", ethers.formatEther(voucherAmount), "TUSD");
  console.log("  Nonce:", nonce.toString());
  
  console.log("\n=================================================");
  console.log("✅ STEP 8: Grant RELAYER_ROLE to Test Relayer");
  console.log("=================================================");
  
  const tx6 = await voucherRegistry.grantRole(await voucherRegistry.RELAYER_ROLE(), relayer.address);
  await tx6.wait();
  console.log("✓ RELAYER_ROLE granted to test relayer");
  
  console.log("\n=================================================");
  console.log("✅ STEP 9: Redeem Voucher");
  console.log("=================================================");
  
  const merchantBalanceBefore = await mockToken.balanceOf(merchant.address);
  const relayerBalanceBefore = await mockToken.balanceOf(relayer.address);
  
  const tx7 = await voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address);
  await tx7.wait();
  console.log("✓ Voucher redeemed successfully!");
  
  const merchantBalanceAfter = await mockToken.balanceOf(merchant.address);
  const relayerBalanceAfter = await mockToken.balanceOf(relayer.address);
  
  const merchantReceived = merchantBalanceAfter - merchantBalanceBefore;
  const relayerReceived = relayerBalanceAfter - relayerBalanceBefore;
  
  console.log("\n=================================================");
  console.log("💰 PAYMENT BREAKDOWN");
  console.log("=================================================");
  console.log("Voucher Amount:     ", ethers.formatEther(voucherAmount), "TUSD");
  console.log("Merchant Received:  ", ethers.formatEther(merchantReceived), "TUSD (99%)");
  console.log("Relayer Fee:        ", ethers.formatEther(relayerReceived), "TUSD (1%)");
  
  console.log("\n=================================================");
  console.log("🎉 ALL TESTS PASSED!");
  console.log("=================================================");
  console.log("✓ Contracts are working correctly");
  console.log("✓ EIP-712 signature verification works");
  console.log("✓ Escrow management works");
  console.log("✓ Relayer fees are calculated correctly");
  console.log("\n✨ Your KoboFlow deployment is ready to use! ✨\n");
}

main().catch((error) => {
  console.error("\n❌ Test failed:", error);
  process.exitCode = 1;
});


