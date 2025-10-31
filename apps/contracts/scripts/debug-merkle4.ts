import { ethers } from "hardhat";
import { MerkleTree } from "merkletreejs";

async function main() {
  console.log("Testing Merkle proof generation...");
  
  // Test data
  const buyer = ethers.getAddress("0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5");
  const merchant = ethers.getAddress("0x1A0A85fd9E79562e85A0861c509E0c2239a6d0D5");
  const amount = ethers.parseEther("100");
  
  // Create leaf hash the same way as the contract
  const packed = ethers.solidityPacked(
    ["address", "address", "uint256"],
    [buyer, merchant, amount]
  );
  const leaf = ethers.keccak256(packed);
  
  console.log("Leaf hash:", leaf);
  
  // Create Merkle tree with multiple leaves
  const leaf2 = ethers.keccak256(ethers.solidityPacked(
    ["address", "address", "uint256"],
    [buyer, merchant, ethers.parseEther("50")]
  ));
  
  const leaves = [leaf, leaf2];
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
  
  // Test with a simple 2-leaf tree manually
  console.log("\n=== Manual verification ===");
  const left = leaf;
  const right = leaf2;
  const combined = ethers.keccak256(ethers.concat([left, right]));
  console.log("Left leaf:", left);
  console.log("Right leaf:", right);
  console.log("Combined hash:", combined);
  console.log("Should match root2:", combined === root2);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });