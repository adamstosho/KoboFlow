// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title MerchantEscrow
 * @dev Manages token escrows for merchants in the KoboFlow system.
 * This contract holds buyer deposits and allows merchants to withdraw funds
 * when vouchers are redeemed through the VoucherRegistry.
 */
contract MerchantEscrow is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // Roles
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    // State variables
    mapping(address => bool) public allowedTokens;
    mapping(address => mapping(address => uint256)) public balances; // merchant => token => amount

    // Events
    event TokenAllowed(address indexed token, bool allowed);
    event TokenDisallowed(address indexed token);
    event Deposit(address indexed buyer, address indexed merchant, address indexed token, uint256 amount);
    event Withdrawal(address indexed merchant, address indexed token, uint256 amount);
    event TransferFromEscrow(address indexed buyer, address indexed recipient, address indexed token, uint256 amount);
    event EmergencyWithdrawal(address indexed token, uint256 amount, address indexed to);

    // Errors
    error InvalidToken();
    error InvalidAmount();
    error InsufficientBalance();
    error TransferFailed();
    error InvalidAddress();

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    /**
     * @dev Add a token to the allowed list
     * @param token The token contract address
     */
    function addAllowedToken(address token) external onlyRole(ADMIN_ROLE) {
        if (token == address(0)) revert InvalidAddress();
        allowedTokens[token] = true;
        emit TokenAllowed(token, true);
    }

    /**
     * @dev Remove a token from the allowed list
     * @param token The token contract address
     */
    function removeAllowedToken(address token) external onlyRole(ADMIN_ROLE) {
        allowedTokens[token] = false;
        emit TokenDisallowed(token);
    }

    /**
     * @dev Deposit tokens into escrow for a merchant
     * @param merchant The merchant address
     * @param token The token contract address
     * @param amount The amount to deposit
     */
    function deposit(address merchant, address token, uint256 amount) external whenNotPaused nonReentrant {
        if (!allowedTokens[token]) revert InvalidToken();
        if (amount == 0) revert InvalidAmount();
        if (merchant == address(0)) revert InvalidAddress();

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        balances[merchant][token] += amount;

        emit Deposit(msg.sender, merchant, token, amount);
    }

    /**
     * @dev Withdraw tokens from escrow (merchant only)
     * @param token The token contract address
     * @param amount The amount to withdraw
     */
    function withdraw(address token, uint256 amount) external whenNotPaused nonReentrant {
        if (amount == 0) revert InvalidAmount();
        if (balances[msg.sender][token] < amount) revert InsufficientBalance();

        balances[msg.sender][token] -= amount;
        IERC20(token).safeTransfer(msg.sender, amount);

        emit Withdrawal(msg.sender, token, amount);
    }

    /**
     * @dev Transfer tokens from escrow to a recipient (called by VoucherRegistry)
     * @param buyer The buyer address (not used in current implementation, kept for interface compatibility)
     * @param merchant The merchant whose escrow balance to deduct from
     * @param recipient The recipient address (merchant or relayer)
     * @param token The token contract address
     * @param amount The amount to transfer
     */
    function transferFromEscrow(
        address buyer,
        address merchant,
        address recipient,
        address token,
        uint256 amount
    ) external onlyRole(RELAYER_ROLE) whenNotPaused nonReentrant {
        if (buyer == address(0)) revert InvalidAddress();
        if (merchant == address(0)) revert InvalidAddress();
        if (recipient == address(0)) revert InvalidAddress();
        if (token == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();
        
        // Check merchant's escrow balance
        require(
            balances[merchant][token] >= amount,
            "MerchantEscrow: insufficient escrow balance"
        );

        balances[merchant][token] -= amount;
        IERC20(token).safeTransfer(recipient, amount);

        emit TransferFromEscrow(buyer, recipient, token, amount);
    }

    /**
     * @dev Emergency withdrawal function for admin
     * @param token The token contract address
     * @param amount The amount to withdraw
     * @param to The recipient address
     */
    function emergencyWithdraw(address token, uint256 amount, address to) external onlyRole(ADMIN_ROLE) {
        if (to == address(0)) revert InvalidAddress();
        if (amount == 0) revert InvalidAmount();

        IERC20(token).safeTransfer(to, amount);
        emit EmergencyWithdrawal(token, amount, to);
    }

    /**
     * @dev Get the balance of a merchant for a specific token
     * @param merchant The merchant address
     * @param token The token contract address
     * @return The balance amount
     */
    function getBalance(address merchant, address token) external view returns (uint256) {
        return balances[merchant][token];
    }

    /**
     * @dev Check if a token is allowed
     * @param token The token contract address
     * @return True if the token is allowed
     */
    function isTokenAllowed(address token) external view returns (bool) {
        return allowedTokens[token];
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