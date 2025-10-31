// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

contract MerkleTest {
    function verifyProof(
        bytes32[] memory proof,
        bytes32 root,
        bytes32 leaf
    ) external pure returns (bool) {
        return MerkleProof.verify(proof, root, leaf);
    }
    
    function hashSettlement(
        address buyer,
        address merchant,
        uint256 amount
    ) external pure returns (bytes32) {
        return keccak256(abi.encodePacked(buyer, merchant, amount));
    }
}

