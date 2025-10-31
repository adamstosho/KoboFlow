// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "./MerchantEscrow.sol";
import "./RelayerRegistry.sol";

/**
 * @title VoucherRegistry
 * @dev Manages voucher redemption with EIP-712 signature verification.
 * This contract handles the core logic for KoboFlow's voucher system.
 */
contract VoucherRegistry is AccessControl, Pausable, ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    // Roles
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    // EIP-712 Type Hash
    bytes32 private constant VOUCHER_TYPEHASH = keccak256(
        "Voucher(address buyer,address merchant,address token,uint256 amount,uint256 nonce,uint256 expiry)"
    );

    // State variables
    MerchantEscrow public immutable merchantEscrow;
    RelayerRegistry public immutable relayerRegistry;

    mapping(address => mapping(uint256 => bool)) public usedNonces;
    mapping(address => uint256) public currentNonces;

    // Events
    event VoucherRedeemed(
        address indexed buyer,
        address indexed merchant,
        address indexed token,
        uint256 amount,
        uint256 nonce,
        address relayer
    );
    event RelayerFeePaid(address indexed relayer, address indexed token, uint256 amount);
    event BatchVouchersRedeemed(uint256 count, address indexed relayer);

    // Errors
    error InvalidSignature();
    error NonceAlreadyUsed();
    error VoucherExpired();
    error InvalidVoucher();
    error InvalidRelayer();
    error InsufficientBalance();
    error TransferFailed();

    // Structs
    struct Voucher {
        address buyer;
        address merchant;
        address token;
        uint256 amount;
        uint256 nonce;
        uint256 expiry;
    }

    constructor(
        address _merchantEscrow,
        address _relayerRegistry
    ) EIP712("KoboFlow", "1") {
        if (_merchantEscrow == address(0) || _relayerRegistry == address(0)) {
            revert InvalidVoucher();
        }

        merchantEscrow = MerchantEscrow(_merchantEscrow);
        relayerRegistry = RelayerRegistry(_relayerRegistry);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(PAUSER_ROLE, msg.sender);
    }

    /**
     * @dev Redeem a single voucher
     * @param voucher The voucher data
     * @param signature The EIP-712 signature
     * @param relayer The relayer address
     */
    function redeemVoucher(
        Voucher memory voucher,
        bytes memory signature,
        address relayer
    ) external whenNotPaused nonReentrant {
        _redeemVoucher(voucher, signature, relayer);
    }

    /**
     * @dev Redeem multiple vouchers in a batch
     * @param vouchers Array of voucher data
     * @param signatures Array of EIP-712 signatures
     * @param relayer The relayer address
     */
    function batchRedeemVouchers(
        Voucher[] memory vouchers,
        bytes[] memory signatures,
        address relayer
    ) external whenNotPaused nonReentrant {
        if (vouchers.length != signatures.length) revert InvalidVoucher();
        if (vouchers.length == 0) revert InvalidVoucher();

        for (uint256 i = 0; i < vouchers.length; i++) {
            _redeemVoucher(vouchers[i], signatures[i], relayer);
        }

        emit BatchVouchersRedeemed(vouchers.length, relayer);
    }

    /**
     * @dev Internal function to redeem a voucher
     * @param voucher The voucher data
     * @param signature The EIP-712 signature
     * @param relayer The relayer address
     */
    function _redeemVoucher(
        Voucher memory voucher,
        bytes memory signature,
        address relayer
    ) internal {
        // Validate voucher
        if (voucher.buyer == address(0) || voucher.merchant == address(0) || voucher.token == address(0)) {
            revert InvalidVoucher();
        }
        if (voucher.amount == 0) revert InvalidVoucher();
        if (voucher.expiry < block.timestamp) revert VoucherExpired();
        if (usedNonces[voucher.buyer][voucher.nonce]) revert NonceAlreadyUsed();

        // Verify signature
        bytes32 structHash = keccak256(abi.encode(
            VOUCHER_TYPEHASH,
            voucher.buyer,
            voucher.merchant,
            voucher.token,
            voucher.amount,
            voucher.nonce,
            voucher.expiry
        ));
        bytes32 hash = _hashTypedDataV4(structHash);
        address signer = ECDSA.recover(hash, signature);
        if (signer != voucher.buyer) revert InvalidSignature();

        // Mark nonce as used
        usedNonces[voucher.buyer][voucher.nonce] = true;
        currentNonces[voucher.buyer] = voucher.nonce + 1;

        // Calculate relayer fee
        uint256 relayerFee = relayerRegistry.calculateFee(relayer, voucher.amount);
        uint256 merchantAmount = voucher.amount - relayerFee;

        // Transfer merchant amount from escrow to merchant
        merchantEscrow.transferFromEscrow(
            voucher.buyer,
            voucher.merchant,
            voucher.merchant,
            voucher.token,
            merchantAmount
        );

        // Pay relayer fee if any - transfer from merchant escrow to relayer
        if (relayerFee > 0) {
            merchantEscrow.transferFromEscrow(
                voucher.buyer,
                voucher.merchant,
                relayer,
                voucher.token,
                relayerFee
            );
            emit RelayerFeePaid(relayer, voucher.token, relayerFee);
        }

        emit VoucherRedeemed(
            voucher.buyer,
            voucher.merchant,
            voucher.token,
            voucher.amount,
            voucher.nonce,
            relayer
        );
    }

    /**
     * @dev Get the next nonce for a buyer
     * @param buyer The buyer address
     * @return The next nonce
     */
    function getNextNonce(address buyer) external view returns (uint256) {
        return currentNonces[buyer];
    }

    /**
     * @dev Check if a nonce has been used
     * @param buyer The buyer address
     * @param nonce The nonce to check
     * @return True if the nonce has been used
     */
    function isNonceUsed(address buyer, uint256 nonce) external view returns (bool) {
        return usedNonces[buyer][nonce];
    }

    /**
     * @dev Verify a voucher signature without redeeming
     * @param voucher The voucher data
     * @param signature The EIP-712 signature
     * @return True if the signature is valid
     */
    function verifyVoucherSignature(
        Voucher memory voucher,
        bytes memory signature
    ) external view returns (bool) {
        bytes32 structHash = keccak256(abi.encode(
            VOUCHER_TYPEHASH,
            voucher.buyer,
            voucher.merchant,
            voucher.token,
            voucher.amount,
            voucher.nonce,
            voucher.expiry
        ));
        bytes32 hash = _hashTypedDataV4(structHash);
        address signer = ECDSA.recover(hash, signature);
        return signer == voucher.buyer;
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