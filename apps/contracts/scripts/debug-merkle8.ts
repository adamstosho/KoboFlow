import { ethers } from "hardhat";
import { MerkleTree } from "merkletreejs";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Testing Merkle proof with contract debugging...");
  
  // Deploy MerkleTest contract
  const MerkleTestFactory = await ethers.getContractFactory("MerkleTest");
  const merkleTest = await MerkleTestFactory.deploy();
  const receipt = await merkleTest.waitForDeployment();
  
  console.log("MerkleTest deployed at:", merkleTest.target);
  console.log("Deployment receipt:", receipt);
  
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
  const tree = new MerkleTree(leaves, ethers.keccak256, { sortPairs: true, sortLeaves: true });
  const root = tree.getHexRoot();
  const proof = tree.getHexProof(leaf);
  
  console.log("Root:", root);
  console.log("Proof:", proof);
  
  // Test with contract
  try {
    console.log("Testing verifyProof...");
    const result = await merkleTest.verifyProof(proof, root, leaf);
    console.log("Contract valid:", result);
  } catch (error) {
    console.log("Contract error:", error.message);
    
    // Try to get more details about the error
    try {
      const tx = await merkleTest.verifyProof.populateTransaction(proof, root, leaf);
      console.log("Transaction data:", tx);
      
      const result = await deployer.call(tx);
      console.log("Raw result:", result);
    } catch (e) {
      console.log("Call error:", e.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

