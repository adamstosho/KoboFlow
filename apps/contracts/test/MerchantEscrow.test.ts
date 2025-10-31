import { expect } from "chai";
import { ethers } from "hardhat";
import { MerchantEscrow, MockERC20 } from "../typechain-types";

describe("MerchantEscrow", function () {
  let merchantEscrow: MerchantEscrow;
  let mockToken: MockERC20;
  let owner: any;
  let admin: any;
  let pauser: any;
  let relayer: any;
  let merchant: any;
  let buyer: any;

  const DEPOSIT_AMOUNT = ethers.parseEther("100");
  const WITHDRAWAL_AMOUNT = ethers.parseEther("50");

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

    // Grant roles
    await merchantEscrow.grantRole(await merchantEscrow.ADMIN_ROLE(), admin.address);
    await merchantEscrow.grantRole(await merchantEscrow.PAUSER_ROLE(), pauser.address);
    await merchantEscrow.grantRole(await merchantEscrow.RELAYER_ROLE(), relayer.address);

    // Add token to allowed list
    await merchantEscrow.connect(admin).addAllowedToken(mockToken.target);

    // Transfer tokens to buyer and approve
    await mockToken.transfer(buyer.address, ethers.parseEther("10000"));
    await mockToken.connect(buyer).approve(merchantEscrow.target, ethers.parseEther("10000"));
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await merchantEscrow.hasRole(await merchantEscrow.DEFAULT_ADMIN_ROLE(), owner.address)).to.be.true;
    });

    it("Should set the correct admin role", async function () {
      expect(await merchantEscrow.hasRole(await merchantEscrow.ADMIN_ROLE(), admin.address)).to.be.true;
    });

    it("Should set the correct pauser role", async function () {
      expect(await merchantEscrow.hasRole(await merchantEscrow.PAUSER_ROLE(), pauser.address)).to.be.true;
    });
  });

  describe("Token Management", function () {
    it("Should allow admin to add allowed token", async function () {
      const newToken = await (await ethers.getContractFactory("MockERC20")).deploy(
        "New Token",
        "NEW",
        18,
        ethers.parseEther("1000")
      );

      await expect(merchantEscrow.connect(admin).addAllowedToken(newToken.target))
        .to.emit(merchantEscrow, "TokenAllowed")
        .withArgs(newToken.target, true);

      expect(await merchantEscrow.isTokenAllowed(newToken.target)).to.be.true;
    });

    it("Should not allow non-admin to add allowed token", async function () {
      const newToken = await (await ethers.getContractFactory("MockERC20")).deploy(
        "New Token",
        "NEW",
        18,
        ethers.parseEther("1000")
      );

      await expect(merchantEscrow.connect(buyer).addAllowedToken(newToken.target))
        .to.be.revertedWithCustomError(merchantEscrow, "AccessControlUnauthorizedAccount");
    });

    it("Should allow admin to remove allowed token", async function () {
      await expect(merchantEscrow.connect(admin).removeAllowedToken(mockToken.target))
        .to.emit(merchantEscrow, "TokenDisallowed")
        .withArgs(mockToken.target);

      expect(await merchantEscrow.isTokenAllowed(mockToken.target)).to.be.false;
    });

    it("Should not allow non-admin to remove allowed token", async function () {
      await expect(merchantEscrow.connect(buyer).removeAllowedToken(mockToken.target))
        .to.be.revertedWithCustomError(merchantEscrow, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Deposits", function () {
    it("Should allow valid deposits", async function () {
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);

      await expect(merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT))
        .to.emit(merchantEscrow, "Deposit")
        .withArgs(buyer.address, merchant.address, mockToken.target, DEPOSIT_AMOUNT);

      expect(await merchantEscrow.getBalance(merchant.address, mockToken.target)).to.equal(DEPOSIT_AMOUNT);
    });

    it("Should not allow deposits with disallowed tokens", async function () {
      const disallowedToken = await (await ethers.getContractFactory("MockERC20")).deploy(
        "Disallowed Token",
        "DIS",
        18,
        ethers.parseEther("1000")
      );

      await disallowedToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);

      await expect(merchantEscrow.connect(buyer).deposit(merchant.address, disallowedToken.target, DEPOSIT_AMOUNT))
        .to.be.revertedWithCustomError(merchantEscrow, "InvalidToken");
    });

    it("Should not allow zero amount deposits", async function () {
      await expect(merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, 0))
        .to.be.revertedWithCustomError(merchantEscrow, "InvalidAmount");
    });

    it("Should not allow deposits to zero address", async function () {
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);

      await expect(merchantEscrow.connect(buyer).deposit(ethers.ZeroAddress, mockToken.target, DEPOSIT_AMOUNT))
        .to.be.revertedWithCustomError(merchantEscrow, "InvalidAddress");
    });
  });

  describe("Withdrawals", function () {
    beforeEach(async function () {
      // Setup deposit
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);
      await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT);
    });

    it("Should allow valid withdrawals", async function () {
      await expect(merchantEscrow.connect(merchant).withdraw(mockToken.target, WITHDRAWAL_AMOUNT))
        .to.emit(merchantEscrow, "Withdrawal")
        .withArgs(merchant.address, mockToken.target, WITHDRAWAL_AMOUNT);

      expect(await merchantEscrow.getBalance(merchant.address, mockToken.target)).to.equal(DEPOSIT_AMOUNT - WITHDRAWAL_AMOUNT);
    });

    it("Should not allow withdrawals exceeding balance", async function () {
      const excessiveAmount = DEPOSIT_AMOUNT + ethers.parseEther("1");

      await expect(merchantEscrow.connect(merchant).withdraw(mockToken.target, excessiveAmount))
        .to.be.revertedWithCustomError(merchantEscrow, "InsufficientBalance");
    });

    it("Should not allow zero amount withdrawals", async function () {
      await expect(merchantEscrow.connect(merchant).withdraw(mockToken.target, 0))
        .to.be.revertedWithCustomError(merchantEscrow, "InvalidAmount");
    });
  });

  describe("Transfer from Escrow", function () {
    beforeEach(async function () {
      // Setup deposit
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);
      await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT);
    });

    it("Should allow relayer to transfer from escrow", async function () {
      await expect(merchantEscrow.connect(relayer).transferFromEscrow(
        buyer.address,
        merchant.address,
        merchant.address,
        mockToken.target,
        WITHDRAWAL_AMOUNT
      ))
        .to.emit(merchantEscrow, "TransferFromEscrow")
        .withArgs(buyer.address, merchant.address, mockToken.target, WITHDRAWAL_AMOUNT);

      expect(await merchantEscrow.getBalance(merchant.address, mockToken.target)).to.equal(DEPOSIT_AMOUNT - WITHDRAWAL_AMOUNT);
    });

    it("Should not allow non-relayer to transfer from escrow", async function () {
      await expect(merchantEscrow.connect(buyer).transferFromEscrow(
        buyer.address,
        merchant.address,
        merchant.address,
        mockToken.target,
        WITHDRAWAL_AMOUNT
      ))
        .to.be.revertedWithCustomError(merchantEscrow, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow transfer exceeding balance", async function () {
      const excessiveAmount = DEPOSIT_AMOUNT + ethers.parseEther("1");

      await expect(merchantEscrow.connect(relayer).transferFromEscrow(
        buyer.address,
        merchant.address,
        merchant.address,
        mockToken.target,
        excessiveAmount
      ))
        .to.be.revertedWith("MerchantEscrow: insufficient escrow balance");
    });
  });

  describe("Emergency Functions", function () {
    it("Should allow admin to emergency withdraw", async function () {
      // First deposit some tokens
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);
      await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT);

      await expect(merchantEscrow.connect(admin).emergencyWithdraw(mockToken.target, WITHDRAWAL_AMOUNT, admin.address))
        .to.emit(merchantEscrow, "EmergencyWithdrawal")
        .withArgs(mockToken.target, WITHDRAWAL_AMOUNT, admin.address);
    });

    it("Should not allow non-admin to emergency withdraw", async function () {
      await expect(merchantEscrow.connect(buyer).emergencyWithdraw(mockToken.target, WITHDRAWAL_AMOUNT, buyer.address))
        .to.be.revertedWithCustomError(merchantEscrow, "AccessControlUnauthorizedAccount");
    });
  });

  describe("Pausable", function () {
    it("Should allow pauser to pause", async function () {
      await expect(merchantEscrow.connect(pauser).pause())
        .to.emit(merchantEscrow, "Paused")
        .withArgs(pauser.address);
    });

    it("Should not allow non-pauser to pause", async function () {
      await expect(merchantEscrow.connect(buyer).pause())
        .to.be.revertedWithCustomError(merchantEscrow, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow deposits when paused", async function () {
      await merchantEscrow.connect(pauser).pause();
      await mockToken.approve(merchantEscrow.target, DEPOSIT_AMOUNT);

      await expect(merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, DEPOSIT_AMOUNT))
        .to.be.revertedWithCustomError(merchantEscrow, "EnforcedPause");
    });

    it("Should allow unpause", async function () {
      await merchantEscrow.connect(pauser).pause();
      await expect(merchantEscrow.connect(pauser).unpause())
        .to.emit(merchantEscrow, "Unpaused")
        .withArgs(pauser.address);
    });
  });
});