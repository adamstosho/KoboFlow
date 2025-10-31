import { expect } from "chai";
import { ethers } from "hardhat";
import { Aggregator, MerchantEscrow, RelayerRegistry, MockERC20 } from "../typechain-types";
import { MerkleTree } from "merkletreejs";

describe("Aggregator", function () {
  let aggregator: Aggregator;
  let merchantEscrow: MerchantEscrow;
  let relayerRegistry: RelayerRegistry;
  let mockToken: MockERC20;
  let owner: any;
  let admin: any;
  let pauser: any;
  let relayer: any;
  let merchant: any;
  let buyer: any;

  const SETTLEMENT_AMOUNT = ethers.parseEther("100");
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

    // Deploy Aggregator
    const AggregatorFactory = await ethers.getContractFactory("Aggregator");
    aggregator = await AggregatorFactory.deploy(
      merchantEscrow.target,
      relayerRegistry.target
    );

    // Grant roles
    await merchantEscrow.grantRole(await merchantEscrow.ADMIN_ROLE(), admin.address);
    await merchantEscrow.grantRole(await merchantEscrow.RELAYER_ROLE(), aggregator.target);
    await relayerRegistry.grantRole(await relayerRegistry.ADMIN_ROLE(), admin.address);
    await aggregator.grantRole(await aggregator.ADMIN_ROLE(), admin.address);
    await aggregator.grantRole(await aggregator.RELAYER_ROLE(), relayer.address);
    await aggregator.grantRole(await aggregator.PAUSER_ROLE(), pauser.address);

    // Setup
    await merchantEscrow.connect(admin).addAllowedToken(mockToken.target);
    await relayerRegistry.connect(admin).registerRelayer(relayer.address, RELAYER_FEE_BPS);
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await aggregator.hasRole(await aggregator.DEFAULT_ADMIN_ROLE(), owner.address)).to.be.true;
    });

    it("Should set the correct admin role", async function () {
      expect(await aggregator.hasRole(await aggregator.ADMIN_ROLE(), admin.address)).to.be.true;
    });

    it("Should set the correct pauser role", async function () {
      expect(await aggregator.hasRole(await aggregator.PAUSER_ROLE(), pauser.address)).to.be.true;
    });

    it("Should set the correct relayer role", async function () {
      expect(await aggregator.hasRole(await aggregator.RELAYER_ROLE(), relayer.address)).to.be.true;
    });
  });

  describe("Batch Creation", function () {
    it("Should allow admin to create batch", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      const totalAmount = SETTLEMENT_AMOUNT;

      await expect(aggregator.connect(admin).createBatch(merkleRoot, totalAmount, mockToken.target))
        .to.emit(aggregator, "BatchCreated")
        .withArgs(1, merkleRoot, totalAmount, mockToken.target);

      const batch = await aggregator.getBatch(1);
      expect(batch.merkleRoot).to.equal(merkleRoot);
      expect(batch.totalAmount).to.equal(totalAmount);
      expect(batch.token).to.equal(mockToken.target);
      expect(batch.isSettled).to.be.false;
    });

    it("Should not allow non-admin to create batch", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      const totalAmount = SETTLEMENT_AMOUNT;

      await expect(aggregator.connect(relayer).createBatch(merkleRoot, totalAmount, mockToken.target))
        .to.be.revertedWithCustomError(aggregator, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow creation with zero merkle root", async function () {
      const totalAmount = SETTLEMENT_AMOUNT;

      await expect(aggregator.connect(admin).createBatch(ethers.ZeroHash, totalAmount, mockToken.target))
        .to.be.revertedWithCustomError(aggregator, "InvalidBatch");
    });

    it("Should not allow creation with zero amount", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));

      await expect(aggregator.connect(admin).createBatch(merkleRoot, 0, mockToken.target))
        .to.be.revertedWithCustomError(aggregator, "InvalidAmount");
    });

    it("Should not allow creation with zero token address", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      const totalAmount = SETTLEMENT_AMOUNT;

      await expect(aggregator.connect(admin).createBatch(merkleRoot, totalAmount, ethers.ZeroAddress))
        .to.be.revertedWithCustomError(aggregator, "InvalidToken");
    });
  });

  describe("Batch Settlement", function () {
    let merkleRoot: string;
    let totalAmount: bigint;

    beforeEach(async function () {
      // Create settlements for the batch
      const settlements = [
        {
          buyer: buyer.address,
          merchant: merchant.address,
          amount: SETTLEMENT_AMOUNT
        }
      ];

      // Generate Merkle tree and proofs
      const { root, proofs } = createMerkleTree(settlements);
      merkleRoot = root;
      totalAmount = SETTLEMENT_AMOUNT;

      // Create batch
      await aggregator.connect(admin).createBatch(merkleRoot, totalAmount, mockToken.target);

      // Ensure there are tokens in the escrow for settlement
      await mockToken.transfer(buyer.address, totalAmount);
      await mockToken.connect(buyer).approve(merchantEscrow.target, totalAmount);
      await merchantEscrow.connect(buyer).deposit(merchant.address, mockToken.target, totalAmount);
    });

    it("Should settle batch with valid proofs", async function () {
      const settlements = [
        {
          buyer: buyer.address,
          merchant: merchant.address,
          amount: SETTLEMENT_AMOUNT
        }
      ];

      const { proofs } = createMerkleTree(settlements);

      await expect(aggregator.connect(relayer).settleBatch(1, proofs, relayer.address))
        .to.emit(aggregator, "BatchSettled")
        .withArgs(1, merkleRoot, totalAmount, mockToken.target, relayer.address);

      expect(await aggregator.isBatchSettled(1)).to.be.true;
    });

    it("Should not allow settlement of non-existent batch", async function () {
      const settlements = [
        {
          buyer: buyer.address,
          merchant: merchant.address,
          amount: SETTLEMENT_AMOUNT
        }
      ];

      const { proofs } = createMerkleTree(settlements);

      await expect(aggregator.connect(relayer).settleBatch(999, proofs, relayer.address))
        .to.be.revertedWithCustomError(aggregator, "InvalidBatch");
    });

    it("Should not allow settlement of already settled batch", async function () {
      const settlements = [
        {
          buyer: buyer.address,
          merchant: merchant.address,
          amount: SETTLEMENT_AMOUNT
        }
      ];

      const { proofs } = createMerkleTree(settlements);

      // First settlement should succeed
      await aggregator.connect(relayer).settleBatch(1, proofs, relayer.address);

      // Second settlement should fail
      await expect(aggregator.connect(relayer).settleBatch(1, proofs, relayer.address))
        .to.be.revertedWithCustomError(aggregator, "BatchAlreadySettled");
    });

    it("Should not allow non-relayer to settle batch", async function () {
      const settlements = [
        {
          buyer: buyer.address,
          merchant: merchant.address,
          amount: SETTLEMENT_AMOUNT
        }
      ];

      const { proofs } = createMerkleTree(settlements);

      await expect(aggregator.connect(buyer).settleBatch(1, proofs, relayer.address))
        .to.be.revertedWithCustomError(aggregator, "AccessControlUnauthorizedAccount");
    });

    it("Should not settle batch with invalid proof", async function () {
      const invalidProof = {
        buyer: buyer.address,
        merchant: merchant.address,
        amount: SETTLEMENT_AMOUNT,
        merkleProof: [ethers.keccak256(ethers.toUtf8Bytes("invalid"))]
      };

      await expect(aggregator.connect(relayer).settleBatch(1, [invalidProof], relayer.address))
        .to.be.revertedWithCustomError(aggregator, "InvalidProof");
    });
  });

  describe("Batch Queries", function () {
    it("Should return correct batch information", async function () {
      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      const totalAmount = SETTLEMENT_AMOUNT;

      await aggregator.connect(admin).createBatch(merkleRoot, totalAmount, mockToken.target);

      const batch = await aggregator.getBatch(1);
      expect(batch.merkleRoot).to.equal(merkleRoot);
      expect(batch.totalAmount).to.equal(totalAmount);
      expect(batch.token).to.equal(mockToken.target);
      expect(batch.isSettled).to.be.false;
      expect(batch.createdAt).to.be.gt(0);
    });

    it("Should return correct next batch ID", async function () {
      expect(await aggregator.getNextBatchId()).to.equal(1);

      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      await aggregator.connect(admin).createBatch(merkleRoot, SETTLEMENT_AMOUNT, mockToken.target);

      expect(await aggregator.getNextBatchId()).to.equal(2);
    });
  });

  describe("Pausable", function () {
    it("Should allow pauser to pause", async function () {
      await expect(aggregator.connect(pauser).pause())
        .to.emit(aggregator, "Paused")
        .withArgs(pauser.address);
    });

    it("Should not allow non-pauser to pause", async function () {
      await expect(aggregator.connect(relayer).pause())
        .to.be.revertedWithCustomError(aggregator, "AccessControlUnauthorizedAccount");
    });

    it("Should not allow batch creation when paused", async function () {
      await aggregator.connect(pauser).pause();

      const merkleRoot = ethers.keccak256(ethers.toUtf8Bytes("test root"));
      await expect(aggregator.connect(admin).createBatch(merkleRoot, SETTLEMENT_AMOUNT, mockToken.target))
        .to.be.revertedWithCustomError(aggregator, "EnforcedPause");
    });

    it("Should allow unpause", async function () {
      await aggregator.connect(pauser).pause();
      await expect(aggregator.connect(pauser).unpause())
        .to.emit(aggregator, "Unpaused")
        .withArgs(pauser.address);
    });
  });

  // Helper function to create Merkle tree and proofs
  function createMerkleTree(settlements: Array<{buyer: string, merchant: string, amount: bigint}>) {
    const leaves = settlements.map(settlement => {
      // Use the same encoding as the contract: abi.encodePacked(buyer, merchant, amount)
      const packed = ethers.solidityPacked(
        ["address", "address", "uint256"],
        [settlement.buyer, settlement.merchant, settlement.amount]
      );
      return ethers.keccak256(packed);
    });

    const tree = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true, sortLeaves: true });
    const root = tree.getHexRoot();

    const proofs = settlements.map((settlement, index) => {
      const packed = ethers.solidityPacked(
        ["address", "address", "uint256"],
        [settlement.buyer, settlement.merchant, settlement.amount]
      );
      const leaf = ethers.keccak256(packed);
      const proof = tree.getHexProof(leaf);
      return {
        buyer: settlement.buyer,
        merchant: settlement.merchant,
        amount: settlement.amount,
        merkleProof: proof
      };
    });

    return { root, proofs };
  }
});