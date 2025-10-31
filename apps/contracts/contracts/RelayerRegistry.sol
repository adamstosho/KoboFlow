// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title RelayerRegistry
 * @dev Manages the whitelist of relayers and their associated fees.
 * This contract controls which addresses can act as relayers in the KoboFlow system.
 */
contract RelayerRegistry is AccessControl, Pausable {
    // Roles
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    // Constants
    uint256 public constant MAX_FEE_BPS = 1000; // 10% maximum fee

    // State variables
    struct RelayerInfo {
        bool isActive;
        uint256 feeBps; // Fee in basis points (1 bps = 0.01%)
        uint256 registeredAt;
    }

    mapping(address => RelayerInfo) public relayers;
    address[] public relayerList;

    // Events
    event RelayerRegistered(address indexed relayer, uint256 feeBps);
    event RelayerUpdated(address indexed relayer, uint256 feeBps, bool isActive);
    event RelayerDeactivated(address indexed relayer);
    event RelayerActivated(address indexed relayer);

    // Errors
    error InvalidRelayer();
    error InvalidFee();
    error RelayerAlreadyExists();
    error RelayerNotFound();
    error InvalidAddress();

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    /**
     * @dev Register a new relayer (self-registration allowed for testing)
     * @param relayer The relayer address
     * @param feeBps The fee in basis points
     */
    function registerRelayer(address relayer, uint256 feeBps) external {
        if (relayer == address(0)) revert InvalidAddress();
        if (feeBps > MAX_FEE_BPS) revert InvalidFee();
        if (relayers[relayer].registeredAt != 0) revert RelayerAlreadyExists();

        relayers[relayer] = RelayerInfo({
            isActive: true,
            feeBps: feeBps,
            registeredAt: block.timestamp
        });

        relayerList.push(relayer);
        emit RelayerRegistered(relayer, feeBps);
    }

    /**
     * @dev Update a relayer's fee and status
     * @param relayer The relayer address
     * @param feeBps The new fee in basis points
     * @param isActive The new active status
     */
    function updateRelayer(address relayer, uint256 feeBps, bool isActive) external onlyRole(ADMIN_ROLE) {
        if (relayer == address(0)) revert InvalidAddress();
        if (feeBps > MAX_FEE_BPS) revert InvalidFee();
        if (relayers[relayer].registeredAt == 0) revert RelayerNotFound();

        relayers[relayer].feeBps = feeBps;
        relayers[relayer].isActive = isActive;

        emit RelayerUpdated(relayer, feeBps, isActive);
    }

    /**
     * @dev Deactivate a relayer
     * @param relayer The relayer address
     */
    function deactivateRelayer(address relayer) external onlyRole(ADMIN_ROLE) {
        if (relayer == address(0)) revert InvalidAddress();
        if (relayers[relayer].registeredAt == 0) revert RelayerNotFound();

        relayers[relayer].isActive = false;
        emit RelayerDeactivated(relayer);
    }

    /**
     * @dev Activate a relayer
     * @param relayer The relayer address
     */
    function activateRelayer(address relayer) external onlyRole(ADMIN_ROLE) {
        if (relayer == address(0)) revert InvalidAddress();
        if (relayers[relayer].registeredAt == 0) revert RelayerNotFound();

        relayers[relayer].isActive = true;
        emit RelayerActivated(relayer);
    }

    /**
     * @dev Check if a relayer is allowed
     * @param relayer The relayer address
     * @return True if the relayer is registered and active
     */
    function isRelayerAllowed(address relayer) external view returns (bool) {
        return relayers[relayer].isActive;
    }

    /**
     * @dev Get relayer information
     * @param relayer The relayer address
     * @return The relayer information
     */
    function getRelayerInfo(address relayer) external view returns (RelayerInfo memory) {
        return relayers[relayer];
    }

    /**
     * @dev Get relayer fee in basis points
     * @param relayer The relayer address
     * @return The fee in basis points
     */
    function getRelayerFeeBps(address relayer) external view returns (uint256) {
        if (!relayers[relayer].isActive) revert RelayerNotFound();
        return relayers[relayer].feeBps;
    }

    /**
     * @dev Calculate the fee amount for a given transaction
     * @param relayer The relayer address
     * @param amount The transaction amount
     * @return The fee amount
     */
    function calculateFee(address relayer, uint256 amount) external view returns (uint256) {
        if (!relayers[relayer].isActive) revert RelayerNotFound();
        return (amount * relayers[relayer].feeBps) / 10000;
    }

    /**
     * @dev Get the list of all relayers
     * @return Array of relayer addresses
     */
    function getAllRelayers() external view returns (address[] memory) {
        return relayerList;
    }

    /**
     * @dev Get the number of registered relayers
     * @return The number of relayers
     */
    function getRelayerCount() external view returns (uint256) {
        return relayerList.length;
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
}