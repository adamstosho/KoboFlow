import { ethers } from "hardhat";
import { MerkleTree } from "merkletreejs";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Testing single leaf Merkle proof...");
  
  // Test data
  const buyer = deployer.address;
  const merchant = deployer.address;
  const amount = ethers.parseEther("100");
  
  // Create leaf hash the same way as the contract
  const packed = ethers.solidityPacked(
    ["address", "address", "uint256"],
    [buyer, merchant, amount]
  );
  const leaf = ethers.keccak256(packed);
  
  console.log("Leaf hash:", leaf);
  
  // Create Merkle tree with single leaf
  const leaves = [leaf];
  console.log("Leaves:", leaves);
  
  // Test different MerkleTree configurations
  console.log("\n=== Testing different MerkleTree configurations ===");
  
  // Configuration 1: Default
  const tree1 = new MerkleTree(leaves, ethers.keccak256);
  const root1 = tree1.getHexRoot();
  const proof1 = tree1.getHexProof(leaf);
  console.log("Config 1 (default):");
  console.log("Root:", root1);
  console.log("Proof:", proof1);
  console.log("Valid:", tree1.verify(proof1, leaf, root1));
  
  // Configuration 2: With sortPairs
  const tree2 = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true });
  const root2 = tree2.getHexRoot();
  const proof2 = tree2.getHexProof(leaf);
  console.log("\nConfig 2 (sortPairs: true):");
  console.log("Root:", root2);
  console.log("Proof:", proof2);
  console.log("Valid:", tree2.verify(proof2, leaf, root2));
  
  // Configuration 3: With sortLeaves
  const tree3 = new MerkleTree(leaves, ethers.keccak256, { sortLeaves: true });
  const root3 = tree3.getHexRoot();
  const proof3 = tree3.getHexProof(leaf);
  console.log("\nConfig 3 (sortLeaves: true):");
  console.log("Root:", root3);
  console.log("Proof:", proof3);
  console.log("Valid:", tree3.verify(proof3, leaf, root3));
  
  // Configuration 4: With both sortPairs and sortLeaves
  const tree4 = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true, sortLeaves: true });
  const root4 = tree4.getHexRoot();
  const proof4 = tree4.getHexProof(leaf);
  console.log("\nConfig 4 (sortPairs: true, sortLeaves: true):");
  console.log("Root:", root4);
  console.log("Proof:", proof4);
  console.log("Valid:", tree4.verify(proof4, leaf, root4));
  
  // Test with contract
  const MerkleTestFactory = await ethers.getContractFactory("MerkleTest");
  const merkleTest = await MerkleTestFactory.deploy();
  await merkleTest.waitForDeployment();
  
  console.log("\n=== Testing with contract ===");
  try {
    console.log("Config 1 contract valid:", await merkleTest.verifyProof(proof1, root1, leaf));
  } catch (e) {
    console.log("Config 1 contract valid: ERROR", e.message);
  }
  
  try {
    console.log("Config 2 contract valid:", await merkleTest.verifyProof(proof2, root2, leaf));
  } catch (e) {
    console.log("Config 2 contract valid: ERROR", e.message);
  }
  
  try {
    console.log("Config 3 contract valid:", await merkleTest.verifyProof(proof3, root3, leaf));
  } catch (e) {
    console.log("Config 3 contract valid: ERROR", e.message);
  }
  
  try {
    console.log("Config 4 contract valid:", await merkleTest.verifyProof(proof4, root4, leaf));
  } catch (e) {
    console.log("Config 4 contract valid: ERROR", e.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

