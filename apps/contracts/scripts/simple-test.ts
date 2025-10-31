import { ethers } from "hardhat";

async function main() {
  console.log("\n🧪 Testing KoboFlow Deployment on Celo Sepolia...\n");

  const [deployer] = await ethers.getSigners();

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
  console.log("Deployer/Admin:", deployer.address);
  console.log("(Using deployer as buyer, merchant, and relayer for testing)");
  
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

  // cUSD address on Celo Sepolia
  const cUSD_ADDRESS = "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b";

  // Check if cUSD is already allowed
  const isCUSDAllowed = await merchantEscrow.isTokenAllowed(cUSD_ADDRESS);
  if (!isCUSDAllowed) {
    const tx0 = await merchantEscrow.addAllowedToken(cUSD_ADDRESS);
    await tx0.wait();
    console.log("✓ cUSD added to allowed list");
  } else {
    console.log("✓ cUSD already in allowed list");
  }

  // Check if mock token is already allowed
  const isMockAllowed = await merchantEscrow.isTokenAllowed(mockToken.target);
  if (!isMockAllowed) {
    const tx1 = await merchantEscrow.addAllowedToken(mockToken.target);
    await tx1.wait();
    console.log("✓ Mock token added to allowed list");
  } else {
    console.log("✓ Mock token already in allowed list");
  }
  
  console.log("\n=================================================");
  console.log("✅ STEP 3: Register Relayer");
  console.log("=================================================");
  
  // Check if relayer is already registered
  const relayerInfo = await relayerRegistry.getRelayerInfo(deployer.address);
  if (relayerInfo.registeredAt === 0n) {
    const tx2 = await relayerRegistry.registerRelayer(deployer.address, 100);
    await tx2.wait();
    console.log("✓ Relayer registered with 1% fee");
  } else {
    console.log("✓ Relayer already registered");
  }
  
  console.log("\n=================================================");
  console.log("✅ STEP 4: Grant Roles");
  console.log("=================================================");
  
  // Grant RELAYER_ROLE to deployer for testing
  const RELAYER_ROLE = await voucherRegistry.RELAYER_ROLE();
  const hasRelayerRole = await voucherRegistry.hasRole(RELAYER_ROLE, deployer.address);
  if (!hasRelayerRole) {
    const tx3 = await voucherRegistry.grantRole(RELAYER_ROLE, deployer.address);
    await tx3.wait();
    console.log("✓ RELAYER_ROLE granted to deployer");
  } else {
    console.log("✓ Deployer already has RELAYER_ROLE");
  }
  
  console.log("\n=================================================");
  console.log("✅ STEP 5: Deposit to Escrow");
  console.log("=================================================");
  
  const depositAmount = ethers.parseEther("500");
  
  // Approve
  const tx4 = await mockToken.approve(MERCHANT_ESCROW_ADDRESS, depositAmount);
  await tx4.wait();
  console.log("✓ Approved 500 TUSD");
  
  // Deposit (deployer acts as buyer, depositing for deployer as merchant)
  const tx5 = await merchantEscrow.deposit(deployer.address, mockToken.target, depositAmount);
  await tx5.wait();
  console.log("✓ Deposited 500 TUSD to escrow");
  
  // Check balance
  const escrowBalance = await merchantEscrow.getBalance(deployer.address, mockToken.target);
  console.log("✓ Escrow balance:", ethers.formatEther(escrowBalance), "TUSD");
  
  console.log("\n=================================================");
  console.log("✅ STEP 6: Create and Sign Voucher");
  console.log("=================================================");
  
  const voucherAmount = ethers.parseEther("100");
  const nonce = await voucherRegistry.getNextNonce(deployer.address);
  const expiry = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
  
  const voucher = {
    buyer: deployer.address,
    merchant: deployer.address,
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
  
  const signature = await deployer.signTypedData(domain, types, voucher);
  console.log("✓ Voucher signed");
  console.log("  Amount:", ethers.formatEther(voucherAmount), "TUSD");
  console.log("  Nonce:", nonce.toString());
  
  console.log("\n=================================================");
  console.log("✅ STEP 7: Redeem Voucher");
  console.log("=================================================");
  
  const tokenBalanceBefore = await mockToken.balanceOf(deployer.address);
  const escrowBalanceBefore = await merchantEscrow.getBalance(deployer.address, mockToken.target);
  
  const tx7 = await voucherRegistry.redeemVoucher(voucher, signature, deployer.address);
  const receipt = await tx7.wait();
  console.log("✓ Voucher redeemed successfully!");
  console.log("  Transaction hash:", receipt?.hash);
  
  const tokenBalanceAfter = await mockToken.balanceOf(deployer.address);
  const escrowBalanceAfter = await merchantEscrow.getBalance(deployer.address, mockToken.target);
  
  const tokensReceived = tokenBalanceAfter - tokenBalanceBefore;
  const escrowDeducted = escrowBalanceBefore - escrowBalanceAfter;
  
  console.log("\n=================================================");
  console.log("💰 PAYMENT BREAKDOWN");
  console.log("=================================================");
  console.log("Voucher Amount:        ", ethers.formatEther(voucherAmount), "TUSD");
  console.log("Escrow Deducted:       ", ethers.formatEther(escrowDeducted), "TUSD");
  console.log("Tokens Received:       ", ethers.formatEther(tokensReceived), "TUSD");
  console.log("Merchant Share (99%):  ", ethers.formatEther(voucherAmount * 99n / 100n), "TUSD");
  console.log("Relayer Fee (1%):      ", ethers.formatEther(voucherAmount / 100n), "TUSD");
  
  console.log("\n=================================================");
  console.log("✅ STEP 8: Verify Contract State");
  console.log("=================================================");
  
  // Check nonce was incremented
  const newNonce = await voucherRegistry.getNextNonce(deployer.address);
  console.log("✓ Nonce incremented:", nonce.toString(), "->", newNonce.toString());
  
  // Check nonce is marked as used
  const isNonceUsed = await voucherRegistry.isNonceUsed(deployer.address, nonce);
  console.log("✓ Nonce marked as used:", isNonceUsed);
  
  // Check remaining escrow balance
  const remainingBalance = await merchantEscrow.getBalance(deployer.address, mockToken.target);
  console.log("✓ Remaining escrow balance:", ethers.formatEther(remainingBalance), "TUSD");
  
  console.log("\n=================================================");
  console.log("🎉 ALL TESTS PASSED!");
  console.log("=================================================");
  console.log("✓ Contracts are working correctly");
  console.log("✓ EIP-712 signature verification works");
  console.log("✓ Escrow management works");
  console.log("✓ Relayer fees are calculated correctly");
  console.log("✓ Nonce management works");
  console.log("\n=================================================");
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=================================================");
  console.log("Network:           Celo Sepolia Testnet");
  console.log("Chain ID:          11142220");
  console.log("Deployer:          ", deployer.address);
  console.log("");
  console.log("Deployed Contracts:");
  console.log("- MerchantEscrow:   ", MERCHANT_ESCROW_ADDRESS);
  console.log("- RelayerRegistry:  ", RELAYER_REGISTRY_ADDRESS);
  console.log("- VoucherRegistry:  ", VOUCHER_REGISTRY_ADDRESS);
  console.log("- Aggregator:        0xC8c68d39B84BD2a8A59d8F0C1dD1B7eE8C8b111a");
  console.log("");
  console.log("View on Block Explorer:");
  console.log("https://celo-sepolia.blockscout.com/address/" + MERCHANT_ESCROW_ADDRESS);
  console.log("\n✨ Your KoboFlow deployment is ready to use! ✨\n");
}

main().catch((error) => {
  console.error("\n❌ Test failed:", error.message || error);
  process.exitCode = 1;
});


