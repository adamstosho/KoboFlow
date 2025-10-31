import { ethers } from "ethers";

// Frontend EIP-712 Integration Example
// This shows how a frontend would integrate with the KoboFlow contracts

interface VoucherData {
  buyer: string;
  merchant: string;
  token: string;
  amount: string;
  nonce: string;
  expiry: string;
}

class KoboFlowFrontend {
  private provider: ethers.BrowserProvider;
  private signer: ethers.JsonRpcSigner;
  private voucherRegistry: ethers.Contract;
  private nextNonceCache: Map<string, bigint> = new Map();
  private nonceLocks: Map<string, Promise<void>> = new Map();

  constructor(
    contractAddress: string,
    contractABI: any
  ) {
    // Initialize provider and signer
    this.provider = new ethers.BrowserProvider(window.ethereum);
    this.signer = this.provider.getSigner();
    
    // Initialize contract instance
    this.voucherRegistry = new ethers.Contract(
      contractAddress,
      contractABI,
      this.signer
    );
  }

  // Connect wallet
  async connectWallet(): Promise<string> {
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });
      return accounts[0];
    } catch (error) {
      console.error("Error connecting wallet:", error);
      throw error;
    }
  }

  // Get next nonce for a buyer (BigInt)
  async getNextNonce(buyerAddress: string): Promise<bigint> {
    return await this.voucherRegistry.getNextNonce(buyerAddress);
  }

  private async acquireNonce(buyerAddress: string): Promise<bigint> {
    // Serialize nonce allocation per buyer to avoid concurrent duplicate nonces
    const currentLock = this.nonceLocks.get(buyerAddress) || Promise.resolve();
    let unlock: () => void;
    const nextLock = new Promise<void>((resolve) => (unlock = resolve));
    this.nonceLocks.set(buyerAddress, currentLock.then(() => nextLock));
    await currentLock; // wait for prior alloc to finish

    try {
      let cached = this.nextNonceCache.get(buyerAddress);
      if (cached === undefined) {
        const onChain = await this.getNextNonce(buyerAddress);
        cached = onChain;
      }
      // Reserve current and increment cache for subsequent concurrent calls
      this.nextNonceCache.set(buyerAddress, (cached as bigint) + 1n);
      return cached as bigint;
    } finally {
      // @ts-expect-error unlock is always set above
      unlock();
    }
  }

  // Check if a nonce has been used
  async isNonceUsed(buyerAddress: string, nonce: number): Promise<boolean> {
    return await this.voucherRegistry.isNonceUsed(buyerAddress, nonce);
  }

  // Create and sign a voucher
  async createAndSignVoucher(
    merchantAddress: string,
    tokenAddress: string,
    amount: string,
    expiryTime: number
  ): Promise<{ voucher: VoucherData; signature: string }> {
    try {
      // Get buyer address
      const buyerAddress = await this.signer.getAddress();
      
      // Allocate a nonce locally to prevent concurrent duplicate nonces
      const nonce = await this.acquireNonce(buyerAddress);

      // Create voucher data
      const voucher: VoucherData = {
        buyer: buyerAddress,
        merchant: merchantAddress,
        token: tokenAddress,
        amount: amount,
        nonce: nonce.toString(),
        expiry: expiryTime.toString()
      };

      // Get chain ID
      const chainId = await this.provider.getNetwork().then(n => n.chainId);

      // Define EIP-712 domain and types
      const domain = {
        name: "KoboFlow",
        version: "1",
        chainId: chainId,
        verifyingContract: this.voucherRegistry.target
      };

      const types = {
        Voucher: [
          { name: "buyer", type: "address" },
          { name: "merchant", type: "address" },
          { name: "token", type: "address" },
          { name: "amount", type: "uint256" },
          { name: "nonce", type: "uint256" },
          { name: "expiry", type: "uint256" }
        ]
      };

      // Sign the voucher
      const signature = await this.signer.signTypedData(domain, types, voucher);

      return { voucher, signature };
    } catch (error) {
      console.error("Error creating and signing voucher:", error);
      throw error;
    }
  }

  // Verify a voucher signature
  async verifyVoucherSignature(
    voucher: VoucherData,
    signature: string
  ): Promise<boolean> {
    try {
      return await this.voucherRegistry.verifyVoucherSignature(
        {
          buyer: voucher.buyer,
          merchant: voucher.merchant,
          token: voucher.token,
          amount: voucher.amount,
          nonce: voucher.nonce,
          expiry: voucher.expiry
        },
        signature
      );
    } catch (error) {
      console.error("Error verifying voucher signature:", error);
      return false;
    }
  }

  // Submit voucher to relayer (this would typically be done via API)
  async submitVoucherToRelayer(
    voucher: VoucherData,
    signature: string,
    relayerEndpoint: string
  ): Promise<Response> {
    try {
      const response = await fetch(relayerEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          voucher: {
            ...voucher,
            // Relayer expects numeric expiry per schema
            expiry: Number(voucher.expiry),
          },
          signature
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response;
    } catch (error) {
      console.error("Error submitting voucher to relayer:", error);
      throw error;
    }
  }

  // Listen for voucher redemption events
  onVoucherRedeemed(
    callback: (buyer: string, merchant: string, token: string, amount: string, nonce: string, relayer: string) => void
  ) {
    this.voucherRegistry.on("VoucherRedeemed", callback);
  }

  // Remove voucher redemption event listener
  offVoucherRedeemed(
    callback: (buyer: string, merchant: string, token: string, amount: string, nonce: string, relayer: string) => void
  ) {
    this.voucherRegistry.off("VoucherRedeemed", callback);
  }
}

// Example usage in a React component
export function useKoboFlow(contractAddress: string, contractABI: any) {
  const [koboFlow, setKoboFlow] = useState<KoboFlowFrontend | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [account, setAccount] = useState<string | null>(null);

  useEffect(() => {
    if (window.ethereum) {
      const instance = new KoboFlowFrontend(contractAddress, contractABI);
      setKoboFlow(instance);
    }
  }, [contractAddress, contractABI]);

  const connectWallet = async () => {
    if (koboFlow) {
      try {
        const address = await koboFlow.connectWallet();
        setAccount(address);
        setIsConnected(true);
      } catch (error) {
        console.error("Failed to connect wallet:", error);
      }
    }
  };

  const createVoucher = async (
    merchantAddress: string,
    tokenAddress: string,
    amount: string,
    expiryTime: number
  ) => {
    if (koboFlow) {
      try {
        return await koboFlow.createAndSignVoucher(
          merchantAddress,
          tokenAddress,
          amount,
          expiryTime
        );
      } catch (error) {
        console.error("Failed to create voucher:", error);
        throw error;
      }
    }
  };

  return {
    koboFlow,
    isConnected,
    account,
    connectWallet,
    createVoucher
  };
}

// Example usage
async function example() {
  const koboFlow = new KoboFlowFrontend(
    "0x1234567890123456789012345678901234567890", // VoucherRegistry address
    [] // Contract ABI
  );

  // Connect wallet
  const account = await koboFlow.connectWallet();
  console.log("Connected account:", account);

  // Create and sign a voucher
  const { voucher, signature } = await koboFlow.createAndSignVoucher(
    "0x0987654321098765432109876543210987654321", // Merchant address
    "0x1234567890123456789012345678901234567890", // Token address
    "100000000000000000000", // 100 tokens
    Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
  );

  console.log("Voucher created:", voucher);
  console.log("Signature:", signature);

  // Verify the signature
  const isValid = await koboFlow.verifyVoucherSignature(voucher, signature);
  console.log("Signature valid:", isValid);

  // Submit to relayer
  try {
    const response = await koboFlow.submitVoucherToRelayer(
      voucher,
      signature,
      "https://api.koboflow.com/vouchers"
    );
    console.log("Voucher submitted:", response);
  } catch (error) {
    console.error("Failed to submit voucher:", error);
  }
}

export { KoboFlowFrontend, VoucherData };