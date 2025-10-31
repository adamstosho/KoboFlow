import { ethers } from "ethers";
import { VoucherRegistry, RelayerRegistry, MerchantEscrow } from "../typechain-types";

// Relayer Node Integration Example
// This shows how a relayer node would integrate with the KoboFlow contracts

interface VoucherData {
  buyer: string;
  merchant: string;
  token: string;
  amount: string;
  nonce: string;
  expiry: string;
  signature: string;
}

class KoboFlowRelayer {
  private provider: ethers.Provider;
  private wallet: ethers.Wallet;
  private voucherRegistry: VoucherRegistry;
  private relayerRegistry: RelayerRegistry;
  private merchantEscrow: MerchantEscrow;

  constructor(
    rpcUrl: string,
    privateKey: string,
    contractAddresses: {
      voucherRegistry: string;
      relayerRegistry: string;
      merchantEscrow: string;
    }
  ) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    
    // Initialize contract instances
    this.voucherRegistry = new ethers.Contract(
      contractAddresses.voucherRegistry,
      VoucherRegistry.abi,
      this.wallet
    ) as any;
    
    this.relayerRegistry = new ethers.Contract(
      contractAddresses.relayerRegistry,
      RelayerRegistry.abi,
      this.wallet
    ) as any;
    
    this.merchantEscrow = new ethers.Contract(
      contractAddresses.merchantEscrow,
      MerchantEscrow.abi,
      this.wallet
    ) as any;
  }

  // Process a single voucher
  async processVoucher(voucherData: VoucherData): Promise<string> {
    try {
      // Verify the voucher signature
      const isValid = await this.voucherRegistry.verifyVoucherSignature(
        {
          buyer: voucherData.buyer,
          merchant: voucherData.merchant,
          token: voucherData.token,
          amount: voucherData.amount,
          nonce: voucherData.nonce,
          expiry: voucherData.expiry
        },
        voucherData.signature
      );

      if (!isValid) {
        throw new Error("Invalid voucher signature");
      }

      // Check if relayer is allowed
      const isAllowed = await this.relayerRegistry.isRelayerAllowed(this.wallet.address);
      if (!isAllowed) {
        throw new Error("Relayer not allowed");
      }

      // Redeem the voucher
      const tx = await this.voucherRegistry.redeemVoucher(
        {
          buyer: voucherData.buyer,
          merchant: voucherData.merchant,
          token: voucherData.token,
          amount: voucherData.amount,
          nonce: voucherData.nonce,
          expiry: voucherData.expiry
        },
        voucherData.signature,
        this.wallet.address
      );

      const receipt = await tx.wait();
      console.log(`Voucher redeemed successfully: ${receipt.transactionHash}`);
      return receipt.transactionHash;
    } catch (error) {
      console.error("Error processing voucher:", error);
      throw error;
    }
  }

  // Process multiple vouchers in a batch
  async processBatch(vouchers: VoucherData[]): Promise<string> {
    try {
      // Check if relayer is allowed
      const isAllowed = await this.relayerRegistry.isRelayerAllowed(this.wallet.address);
      if (!isAllowed) {
        throw new Error("Relayer not allowed");
      }

      // Prepare voucher data and signatures
      const voucherStructs = vouchers.map(v => ({
        buyer: v.buyer,
        merchant: v.merchant,
        token: v.token,
        amount: v.amount,
        nonce: v.nonce,
        expiry: v.expiry
      }));

      const signatures = vouchers.map(v => v.signature);

      // Redeem batch
      const tx = await this.voucherRegistry.batchRedeemVouchers(
        voucherStructs,
        signatures,
        this.wallet.address
      );

      const receipt = await tx.wait();
      console.log(`Batch redeemed successfully: ${receipt.transactionHash}`);
      return receipt.transactionHash;
    } catch (error) {
      console.error("Error processing batch:", error);
      throw error;
    }
  }

  // Get relayer fee information
  async getRelayerFee(amount: string): Promise<string> {
    const fee = await this.relayerRegistry.calculateFee(this.wallet.address, amount);
    return fee.toString();
  }

  // Check if relayer is active
  async isRelayerActive(): Promise<boolean> {
    return await this.relayerRegistry.isRelayerAllowed(this.wallet.address);
  }

  // Get relayer info
  async getRelayerInfo() {
    return await this.relayerRegistry.getRelayerInfo(this.wallet.address);
  }
}

// Example usage
async function main() {
  const relayer = new KoboFlowRelayer(
    process.env.CELO_SEPOLIA_RPC_URL || "https://forno.celo-sepolia.celo-testnet.org",
    process.env.PRIVATE_KEY || "",
    {
      voucherRegistry: process.env.VOUCHER_REGISTRY_ADDRESS || "",
      relayerRegistry: process.env.RELAYER_REGISTRY_ADDRESS || "",
      merchantEscrow: process.env.MERCHANT_ESCROW_ADDRESS || ""
    }
  );

  // Check if relayer is active
  const isActive = await relayer.isRelayerActive();
  console.log("Relayer active:", isActive);

  if (isActive) {
    // Get relayer info
    const info = await relayer.getRelayerInfo();
    console.log("Relayer info:", info);

    // Example voucher data (would come from your API)
    const voucherData: VoucherData = {
      buyer: "0x1234567890123456789012345678901234567890",
      merchant: "0x0987654321098765432109876543210987654321",
      token: "0x1234567890123456789012345678901234567890",
      amount: "100000000000000000000", // 100 tokens
      nonce: "0",
      expiry: "1700000000",
      signature: "0x..."
    };

    // Process the voucher
    try {
      const txHash = await relayer.processVoucher(voucherData);
      console.log("Voucher processed:", txHash);
    } catch (error) {
      console.error("Failed to process voucher:", error);
    }
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { KoboFlowRelayer, VoucherData };