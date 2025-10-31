import { ethers } from "hardhat";
import { MerkleTree } from "merkletreejs";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Debugging Merkle proof generation...");
  
  // Test data
  const buyer = deployer.address;
  const merchant = deployer.address;
  const amount = ethers.parseEther("100");
  
  console.log("Buyer:", buyer);
  console.log("Merchant:", merchant);
  console.log("Amount:", amount.toString());
  
  // Create leaf hash the same way as the contract
  const packed = ethers.solidityPacked(
    ["address", "address", "uint256"],
    [buyer, merchant, amount]
  );
  const leaf = ethers.keccak256(packed);
  
  console.log("Packed data:", packed);
  console.log("Leaf hash:", leaf);
  
  // Create Merkle tree
  const tree = new MerkleTree([leaf], ethers.keccak256, { sortPairs: true });
  const root = tree.getHexRoot();
  const proof = tree.getHexProof(leaf);
  
  console.log("Merkle root:", root);
  console.log("Merkle proof:", proof);
  
  // Verify the proof
  const isValid = tree.verify(proof, leaf, root);
  console.log("Proof is valid:", isValid);
  
  // Test with the contract
  const addresses = require("../deployments/celo-sepolia/Aggregator.json");
  const aggregator = await ethers.getContractAt("Aggregator", addresses.address);
  
  console.log("Testing with contract...");
  
  // Deploy a mock token
  const MockERC20Factory = await ethers.getContractFactory("MockERC20");
  const mockToken = await MockERC20Factory.deploy(
    "Test Token",
    "TEST",
    18,
    ethers.parseEther("1000000")
  );
  
  console.log("Mock token deployed at:", mockToken.target);
  
  // Create batch
  const tx1 = await aggregator.connect(deployer).createBatch(root, amount, mockToken.target);
  await tx1.wait();
  console.log("Batch created");
  
  // Try to settle
  const settlementProof = {
    buyer: buyer,
    merchant: merchant,
    amount: amount,
    merkleProof: proof
  };
  
  try {
    const tx2 = await aggregator.connect(deployer).settleBatch(1, [settlementProof], deployer.address);
    await tx2.wait();
    console.log("Settlement successful!");
  } catch (error) {
    console.log("Settlement failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
