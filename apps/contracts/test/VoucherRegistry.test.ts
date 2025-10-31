import { expect } from "chai";
import { ethers } from "hardhat";
import { VoucherRegistry, MerchantEscrow, RelayerRegistry, MockERC20 } from "../typechain-types";

describe("VoucherRegistry", function () {
  let voucherRegistry: VoucherRegistry;
  let merchantEscrow: MerchantEscrow;
  let relayerRegistry: RelayerRegistry;
  let mockToken: MockERC20;
  let owner: any;
  let admin: any;
  let pauser: any;
  let relayer: any;
  let merchant: any;
  let buyer: any;

  const VOUCHER_AMOUNT = ethers.parseEther("100");
  const RELAYER_FEE_BPS = 100; // 1%
  const DEPOSIT_AMOUNT = ethers.parseEther("1000");

  beforeEach(async function () {
    [owner, admin, pauser, relayer, merchant, buyer] = await ethers.getSigners();

    // Deploy MockERC20
    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    mockToken = await MockERC20Factory.deploy(
      "Test Token",
      "TEST",
      18,
      ethers.parseEther("1000000")
    );

    // Deploy MerchantEscrow
    const MerchantEscrowFactory = await ethers.getContractFactory("MerchantEscrow");
    merchantEscrow = await MerchantEscrowFactory.deploy();

    // Deploy RelayerRegistry
    const RelayerRegistryFactory = await ethers.getContractFactory("RelayerRegistry");
    relayerRegistry = await RelayerRegistryFactory.deploy();

    // Deploy VoucherRegistry
    const VoucherRegistryFactory = await ethers.getContractFactory("VoucherRegistry");
    voucherRegistry = await VoucherRegistryFactory.deploy(
      merchantEscrow.target,
      relayerRegistry.target
    );

    // Grant roles
    await merchantEscrow.grantRole(await merchantEscrow.ADMIN_ROLE(), admin.address);
    await merchantEscrow.grantRole(await merchantEscrow.RELAYER_ROLE(), voucherRegistry.target);
    await relayerRegistry.grantRole(await relayerRegistry.ADMIN_ROLE(), admin.address);
    await voucherRegistry.grantRole(await voucherRegistry.RELAYER_ROLE(), relayer.address);
    await voucherRegistry.grantRole(await voucherRegistry.PAUSER_ROLE(), pauser.address);

    // Setup
    await merchantEscrow.connect(admin).addAllowedToken(mockToken.target);
    await relayerRegistry.connect(admin).registerRelayer(relayer.address, RELAYER_FEE_BPS);
    await mockToken.transfer(buyer.address, ethers.parseEther("10000"));
    await mockToken.connect(buyer).approve(merchantEscrow.target, ethers.parseEther("10000"));
    await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT);
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await voucherRegistry.hasRole(await voucherRegistry.DEFAULT_ADMIN_ROLE(), owner.address)).to.be.true;
    });

    it("Should set the correct admin role", async function () {
      expect(await voucherRegistry.hasRole(await voucherRegistry.ADMIN_ROLE(), owner.address)).to.be.true;
    });

    it("Should set the correct pauser role", async function () {
      expect(await voucherRegistry.hasRole(await voucherRegistry.PAUSER_ROLE(), pauser.address)).to.be.true;
    });

    it("Should set the correct relayer role", async function () {
      expect(await voucherRegistry.hasRole(await voucherRegistry.RELAYER_ROLE(), relayer.address)).to.be.true;
    });
  });

  describe("Voucher Redemption", function () {
    let domain: any;
    let types: any;

    beforeEach(async function () {
      domain = {
        name: "KoboFlow",
        version: "1",
        chainId: await ethers.provider.getNetwork().then(n => n.chainId),
        verifyingContract: voucherRegistry.target
      };

      types = {
        Voucher: [
          { name: "buyer", type: "address" },
          { name: "merchant", type: "address" },
          { name: "token", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "expiry", type: "uint256" }
        ]
      };
    });

    it("Should redeem valid voucher", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await buyer.signTypedData(domain, types, voucher);

      await expect(voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address))
        .to.emit(voucherRegistry, "VoucherRedeemed")
        .withArgs(buyer.address, merchant.address, mockToken.target, VOUCHER_AMOUNT, nonce, relayer.address);

      // Check that nonce was marked as used
      expect(await voucherRegistry.isNonceUsed(buyer.address, nonce)).to.be.true;
      expect(await voucherRegistry.getNextNonce(buyer.address)).to.equal(nonce + 1n);
    });

    it("Should not redeem voucher with invalid signature", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await merchant.signTypedData(domain, types, voucher); // Wrong signer

      await expect(voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address))
        .to.be.revertedWithCustomError(voucherRegistry, "InvalidSignature");
    });

    it("Should not redeem expired voucher", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await buyer.signTypedData(domain, types, voucher);

      await expect(voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address))
        .to.be.revertedWithCustomError(voucherRegistry, "VoucherExpired");
    });

    it("Should not redeem voucher with used nonce", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await buyer.signTypedData(domain, types, voucher);

      // First redemption should succeed
      await voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address);

      // Second redemption with same nonce should fail
      await expect(voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address))
        .to.be.revertedWithCustomError(voucherRegistry, "NonceAlreadyUsed");
    });

    it("Should not allow non-relayer to redeem voucher", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await buyer.signTypedData(domain, types, voucher);

      await expect(voucherRegistry.connect(buyer).redeemVoucher(voucher, signature, relayer.address))
        .to.be.revertedWithCustomError(voucherRegistry, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Batch Redemption", function () {
    let domain: any;
    let types: any;

    beforeEach(async function () {
      domain = {
        name: "KoboFlow",
        version: "1",
        chainId: await ethers.provider.getNetwork().then(n => n.chainId),
        verifyingContract: voucherRegistry.target
      };

      types = {
        Voucher: [
          { name: "buyer", type: "address" },
          { name: "merchant", type: "address" },
          { name: "token", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "expiry", type: "uint256" }
        ]
      };
    });

    it("Should redeem multiple vouchers in batch", async function () {
      const nonce1 = await voucherRegistry.getNextNonce(buyer.address);
      const nonce2 = nonce1 + 1n;
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher1 = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce1,
        expiry: expiry
      };

      const voucher2 = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce2,
        expiry: expiry
      };

      const signature1 = await buyer.signTypedData(domain, types, voucher1);
      const signature2 = await buyer.signTypedData(domain, types, voucher2);

      await expect(voucherRegistry.connect(relayer).batchRedeemVouchers(
        [voucher1, voucher2],
        [signature1, signature2],
        relayer.address
      ))
        .to.emit(voucherRegistry, "BatchVouchersRedeemed")
        .withArgs(2, relayer.address);

      expect(await voucherRegistry.isNonceUsed(buyer.address, nonce1)).to.be.true;
      expect(await voucherRegistry.isNonceUsed(buyer.address, nonce2)).to.be.true;
    });

    it("Should not redeem batch with mismatched arrays", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

      const signature = await buyer.signTypedData(domain, types, voucher);

      await expect(voucherRegistry.connect(relayer).batchRedeemVouchers(
        [voucher],
        [signature, signature], // Mismatched arrays
        relayer.address
      ))
        .to.be.revertedWithCustomError(voucherRegistry, "InvalidVoucher");
    });
  });

  describe("Nonce Management", function () {
    it("Should track nonce usage correctly", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      
      expect(await voucherRegistry.isNonceUsed(buyer.address, nonce)).to.be.false;
      
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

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
      
      await voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address);
      
      expect(await voucherRegistry.isNonceUsed(buyer.address, nonce)).to.be.true;
    });

    it("Should return correct next nonce", async function () {
      const initialNonce = await voucherRegistry.getNextNonce(buyer.address);
      expect(initialNonce).to.equal(0);
    });
  });

  describe("Signature Verification", function () {
    it("Should verify valid signature", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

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
      
      expect(await voucherRegistry.verifyVoucherSignature(voucher, signature)).to.be.true;
    });

    it("Should reject invalid signature", async function () {
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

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

      const signature = await merchant.signTypedData(domain, types, voucher); // Wrong signer
      
      expect(await voucherRegistry.verifyVoucherSignature(voucher, signature)).to.be.false;
    });
  });

  describe("Pausable", function () {
    it("Should allow pauser to pause", async function () {
      await expect(voucherRegistry.connect(pauser).pause())
        .to.emit(voucherRegistry, "Paused")
        .withArgs(pauser.address);
    });

    it("Should not allow non-pauser to pause", async function () {
      await expect(voucherRegistry.connect(buyer).pause())
        .to.be.revertedWithCustomError(voucherRegistry, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow voucher redemption when paused", async function () {
      await voucherRegistry.connect(pauser).pause();
      
      const nonce = await voucherRegistry.getNextNonce(buyer.address);
      const expiry = Math.floor(Date.now() / 1000) + 3600;
      
      const voucher = {
        buyer: buyer.address,
        merchant: merchant.address,
        token: mockToken.target,
        amount: VOUCHER_AMOUNT,
        nonce: nonce,
        expiry: expiry
      };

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

      await expect(voucherRegistry.connect(relayer).redeemVoucher(voucher, signature, relayer.address))
        .to.be.revertedWithCustomError(voucherRegistry, "EnforcedPause");
    });

    it("Should allow unpause", async function () {
      await voucherRegistry.connect(pauser).pause();
      await expect(voucherRegistry.connect(pauser).unpause())
        .to.emit(voucherRegistry, "Unpaused")
        .withArgs(pauser.address);
    });
  });
});