// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "./MerchantEscrow.sol";
import "./RelayerRegistry.sol";

/**
 * @title Aggregator
 * @dev Handles batch processing of transactions using Merkle proofs for efficiency.
 * This contract allows for efficient settlement of multiple transactions in a single call.
 */
contract Aggregator is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Roles
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    // State variables
    MerchantEscrow public immutable merchantEscrow;
    RelayerRegistry public immutable relayerRegistry;

    struct Batch {
        bytes32 merkleRoot;
        uint256 totalAmount;
        address token;
        bool isSettled;
        uint256 createdAt;
    }

    mapping(uint256 => Batch) public batches;
    uint256 public nextBatchId = 1;

    // Events
    event BatchCreated(uint256 indexed batchId, bytes32 merkleRoot, uint256 totalAmount, address token);
    event BatchSettled(uint256 indexed batchId, bytes32 merkleRoot, uint256 totalAmount, address token, address relayer);
    event SettlementProcessed(address indexed buyer, address indexed merchant, uint256 amount, address token);

    // Errors
    error InvalidBatch();
    error BatchAlreadySettled();
    error InvalidProof();
    error InvalidToken();
    error InvalidAmount();
    error InvalidAddress();

    constructor(
        address _merchantEscrow,
        address _relayerRegistry
    ) {
        if (_merchantEscrow == address(0) || _relayerRegistry == address(0)) {
            revert InvalidAddress();
        }

        merchantEscrow = MerchantEscrow(_merchantEscrow);
        relayerRegistry = RelayerRegistry(_relayerRegistry);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    /**
     * @dev Create a new batch with a Merkle root
     * @param merkleRoot The Merkle root of the batch
     * @param totalAmount The total amount in the batch
     * @param token The token contract address
     * @return batchId The ID of the created batch
     */
    function createBatch(
        bytes32 merkleRoot,
        uint256 totalAmount,
        address token
    ) external onlyRole(ADMIN_ROLE) whenNotPaused returns (uint256 batchId) {
        if (merkleRoot == bytes32(0)) revert InvalidBatch();
        if (totalAmount == 0) revert InvalidAmount();
        if (token == address(0)) revert InvalidToken();

        batchId = nextBatchId++;
        batches[batchId] = Batch({
            merkleRoot: merkleRoot,
            totalAmount: totalAmount,
            token: token,
            isSettled: false,
            createdAt: block.timestamp
        });

        emit BatchCreated(batchId, merkleRoot, totalAmount, token);
    }

    /**
     * @dev Settle a batch using Merkle proofs
     * @param batchId The batch ID to settle
     * @param proofs Array of settlement proofs
     * @param relayer The relayer address
     */
    function settleBatch(
        uint256 batchId,
        SettlementProof[] memory proofs,
        address relayer
    ) external onlyRole(RELAYER_ROLE) whenNotPaused nonReentrant {
        Batch storage batch = batches[batchId];
        if (batch.createdAt == 0) revert InvalidBatch();
        if (batch.isSettled) revert BatchAlreadySettled();

        // Verify all proofs
        for (uint256 i = 0; i < proofs.length; i++) {
            SettlementProof memory proof = proofs[i];
            
            // Validate proof data
            if (proof.buyer == address(0) || proof.merchant == address(0)) {
                revert InvalidAddress();
            }
            if (proof.amount == 0) revert InvalidAmount();

            // Verify Merkle proof
            bytes32 leaf = keccak256(abi.encodePacked(proof.buyer, proof.merchant, proof.amount));
            if (!MerkleProof.verify(proof.merkleProof, batch.merkleRoot, leaf)) {
                revert InvalidProof();
            }

            // Process settlement
            _processSettlement(proof.buyer, proof.merchant, proof.amount, batch.token, relayer);
        }

        // Mark batch as settled
        batch.isSettled = true;

        emit BatchSettled(batchId, batch.merkleRoot, batch.totalAmount, batch.token, relayer);
    }

    /**
     * @dev Process a single settlement
     * @param buyer The buyer address
     * @param merchant The merchant address
     * @param amount The settlement amount
     * @param token The token contract address
     * @param relayer The relayer address
     */
    function _processSettlement(
        address buyer,
        address merchant,
        uint256 amount,
        address token,
        address relayer
    ) internal {
        // Calculate relayer fee
        uint256 relayerFee = relayerRegistry.calculateFee(relayer, amount);
        uint256 merchantAmount = amount - relayerFee;

        // Transfer merchant amount from escrow to merchant
        merchantEscrow.transferFromEscrow(buyer, merchant, merchant, token, merchantAmount);

        // Pay relayer fee if any
        if (relayerFee > 0) {
            merchantEscrow.transferFromEscrow(buyer, merchant, relayer, token, relayerFee);
        }

        emit SettlementProcessed(buyer, merchant, amount, token);
    }

    /**
     * @dev Get batch information
     * @param batchId The batch ID
     * @return The batch information
     */
    function getBatch(uint256 batchId) external view returns (Batch memory) {
        return batches[batchId];
    }

    /**
     * @dev Check if a batch is settled
     * @param batchId The batch ID
     * @return True if the batch is settled
     */
    function isBatchSettled(uint256 batchId) external view returns (bool) {
        return batches[batchId].isSettled;
    }

    /**
     * @dev Get the next batch ID
     * @return The next batch ID
     */
    function getNextBatchId() external view returns (uint256) {
        return nextBatchId;
    }

    /**
     * @dev Pause the contract
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    // Structs
    struct SettlementProof {
        address buyer;
        address merchant;
        uint256 amount;
        bytes32[] merkleProof;
    }
}