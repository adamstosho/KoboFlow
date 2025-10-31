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
  
  // Method 1: Using ethers.solidityPacked (what I'm using in tests)
  const packed1 = ethers.solidityPacked(
    ["address", "address", "uint256"],
    [buyer, merchant, amount]
  );
  const leaf1 = ethers.keccak256(packed1);
  
  console.log("Method 1 - solidityPacked:");
  console.log("Packed data:", packed1);
  console.log("Leaf hash:", leaf1);
  
  // Method 2: Using abi.encodePacked (what the contract uses)
  const packed2 = ethers.AbiCoder.defaultAbiCoder().encode(
    ["address", "address", "uint256"],
    [buyer, merchant, amount]
  );
  const leaf2 = ethers.keccak256(packed2);
  
  console.log("Method 2 - abi.encode:");
  console.log("Packed data:", packed2);
  console.log("Leaf hash:", leaf2);
  
  // Method 3: Manual concatenation (like abi.encodePacked)
  const packed3 = ethers.concat([
    buyer,
    merchant,
    ethers.zeroPadValue(ethers.toBeHex(amount), 32)
  ]);
  const leaf3 = ethers.keccak256(packed3);
  
  console.log("Method 3 - manual concat:");
  console.log("Packed data:", packed3);
  console.log("Leaf hash:", leaf3);
  
  // Check if they're the same
  console.log("leaf1 === leaf2:", leaf1 === leaf2);
  console.log("leaf1 === leaf3:", leaf1 === leaf3);
  console.log("leaf2 === leaf3:", leaf2 === leaf3);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
