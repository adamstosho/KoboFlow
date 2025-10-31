import { expect } from "chai";
import { ethers } from "hardhat";
import { RelayerRegistry } from "../typechain-types";

describe("RelayerRegistry", function () {
  let relayerRegistry: RelayerRegistry;
  let owner: any;
  let admin: any;
  let pauser: any;
  let relayer1: any;
  let relayer2: any;

  const RELAYER_FEE_BPS = 100; // 1%
  const MAX_FEE_BPS = 1000; // 10%

  beforeEach(async function () {
    [owner, admin, pauser, relayer1, relayer2] = await ethers.getSigners();

    // Deploy RelayerRegistry
    const RelayerRegistryFactory = await ethers.getContractFactory("RelayerRegistry");
    relayerRegistry = await RelayerRegistryFactory.deploy();

    // Grant roles
    await relayerRegistry.grantRole(await relayerRegistry.ADMIN_ROLE(), admin.address);
    await relayerRegistry.grantRole(await relayerRegistry.PAUSER_ROLE(), pauser.address);
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await relayerRegistry.hasRole(await relayerRegistry.DEFAULT_ADMIN_ROLE(), owner.address)).to.be.true;
    });

    it("Should set the correct admin role", async function () {
      expect(await relayerRegistry.hasRole(await relayerRegistry.ADMIN_ROLE(), admin.address)).to.be.true;
    });

    it("Should set the correct pauser role", async function () {
      expect(await relayerRegistry.hasRole(await relayerRegistry.PAUSER_ROLE(), pauser.address)).to.be.true;
    });

    it("Should have correct max fee", async function () {
      expect(await relayerRegistry.MAX_FEE_BPS()).to.equal(MAX_FEE_BPS);
    });
  });

  describe("Relayer Registration", function () {
    it("Should allow admin to register relayer", async function () {
      await expect(relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS))
        .to.emit(relayerRegistry, "RelayerRegistered")
        .withArgs(relayer1.address, RELAYER_FEE_BPS);

      expect(await relayerRegistry.isRelayerAllowed(relayer1.address)).to.be.true;
      expect(await relayerRegistry.getRelayerFeeBps(relayer1.address)).to.equal(RELAYER_FEE_BPS);
    });

    it("Should not allow non-admin to register relayer", async function () {
      await expect(relayerRegistry.connect(relayer1).registerRelayer(relayer1.address, RELAYER_FEE_BPS))
        .to.be.revertedWithCustomError(relayerRegistry, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow registration with zero address", async function () {
      await expect(relayerRegistry.connect(admin).registerRelayer(ethers.ZeroAddress, RELAYER_FEE_BPS))
        .to.be.revertedWithCustomError(relayerRegistry, "InvalidAddress");
    });

    it("Should not allow registration with excessive fee", async function () {
      const excessiveFee = MAX_FEE_BPS + 1;
      await expect(relayerRegistry.connect(admin).registerRelayer(relayer1.address, excessiveFee))
        .to.be.revertedWithCustomError(relayerRegistry, "InvalidFee");
    });

    it("Should not allow duplicate registration", async function () {
      await relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS);
      
      await expect(relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS))
        .to.be.revertedWithCustomError(relayerRegistry, "RelayerAlreadyExists");
    });
  });

  describe("Relayer Updates", function () {
    beforeEach(async function () {
      await relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS);
    });

    it("Should allow admin to update relayer", async function () {
      const newFee = 200;
      await expect(relayerRegistry.connect(admin).updateRelayer(relayer1.address, newFee, true))
        .to.emit(relayerRegistry, "RelayerUpdated")
        .withArgs(relayer1.address, newFee, true);

      expect(await relayerRegistry.getRelayerFeeBps(relayer1.address)).to.equal(newFee);
    });

    it("Should not allow non-admin to update relayer", async function () {
      await expect(relayerRegistry.connect(relayer1).updateRelayer(relayer1.address, 200, true))
        .to.be.revertedWithCustomError(relayerRegistry, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow update with excessive fee", async function () {
      const excessiveFee = MAX_FEE_BPS + 1;
      await expect(relayerRegistry.connect(admin).updateRelayer(relayer1.address, excessiveFee, true))
        .to.be.revertedWithCustomError(relayerRegistry, "InvalidFee");
    });

    it("Should not allow update of non-existent relayer", async function () {
      await expect(relayerRegistry.connect(admin).updateRelayer(relayer2.address, 200, true))
        .to.be.revertedWithCustomError(relayerRegistry, "RelayerNotFound");
    });
  });

  describe("Relayer Activation/Deactivation", function () {
    beforeEach(async function () {
      await relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS);
    });

    it("Should allow admin to deactivate relayer", async function () {
      await expect(relayerRegistry.connect(admin).deactivateRelayer(relayer1.address))
        .to.emit(relayerRegistry, "RelayerDeactivated")
        .withArgs(relayer1.address);

      expect(await relayerRegistry.isRelayerAllowed(relayer1.address)).to.be.false;
    });

    it("Should allow admin to activate relayer", async function () {
      await relayerRegistry.connect(admin).deactivateRelayer(relayer1.address);
      
      await expect(relayerRegistry.connect(admin).activateRelayer(relayer1.address))
        .to.emit(relayerRegistry, "RelayerActivated")
        .withArgs(relayer1.address);

      expect(await relayerRegistry.isRelayerAllowed(relayer1.address)).to.be.true;
    });

    it("Should not allow non-admin to deactivate relayer", async function () {
      await expect(relayerRegistry.connect(relayer1).deactivateRelayer(relayer1.address))
        .to.be.revertedWithCustomError(relayerRegistry, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow deactivation of non-existent relayer", async function () {
      await expect(relayerRegistry.connect(admin).deactivateRelayer(relayer2.address))
        .to.be.revertedWithCustomError(relayerRegistry, "RelayerNotFound");
    });
  });

  describe("Fee Calculation", function () {
    beforeEach(async function () {
      await relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS);
    });

    it("Should calculate correct fee", async function () {
      const amount = ethers.parseEther("100");
      const expectedFee = (amount * BigInt(RELAYER_FEE_BPS)) / BigInt(10000);
      
      expect(await relayerRegistry.calculateFee(relayer1.address, amount)).to.equal(expectedFee);
    });

    it("Should return zero fee for zero amount", async function () {
      expect(await relayerRegistry.calculateFee(relayer1.address, 0)).to.equal(0);
    });

    it("Should not calculate fee for inactive relayer", async function () {
      await relayerRegistry.connect(admin).deactivateRelayer(relayer1.address);
      
      await expect(relayerRegistry.calculateFee(relayer1.address, ethers.parseEther("100")))
        .to.be.revertedWithCustomError(relayerRegistry, "RelayerNotFound");
    });
  });

  describe("Relayer Queries", function () {
    beforeEach(async function () {
      await relayerRegistry.connect(admin).registerRelayer(relayer1.address, RELAYER_FEE_BPS);
      await relayerRegistry.connect(admin).registerRelayer(relayer2.address, 200);
    });

    it("Should return correct relayer info", async function () {
      const info = await relayerRegistry.getRelayerInfo(relayer1.address);
      expect(info.isActive).to.be.true;
      expect(info.feeBps).to.equal(RELAYER_FEE_BPS);
      expect(info.registeredAt).to.be.gt(0);
    });

    it("Should return all relayers", async function () {
      const allRelayers = await relayerRegistry.getAllRelayers();
      expect(allRelayers).to.include(relayer1.address);
      expect(allRelayers).to.include(relayer2.address);
    });

    it("Should return correct relayer count", async function () {
      expect(await relayerRegistry.getRelayerCount()).to.equal(2);
    });
  });

  describe("Pausable", function () {
    it("Should allow pauser to pause", async function () {
      await expect(relayerRegistry.connect(pauser).pause())
        .to.emit(relayerRegistry, "Paused")
        .withArgs(pauser.address);
    });

    it("Should not allow non-pauser to pause", async function () {
      await expect(relayerRegistry.connect(relayer1).pause())
        .to.be.revertedWithCustomError(relayerRegistry, "AccessControlUnauthorizedAccount");
    });

    it("Should allow unpause", async function () {
      await relayerRegistry.connect(pauser).pause();
      await expect(relayerRegistry.connect(pauser).unpause())
        .to.emit(relayerRegistry, "Unpaused")
        .withArgs(pauser.address);
    });
  });
});