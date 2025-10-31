// Simple IPFS service using public gateways
// No installation required, works immediately!

export interface IPFSUploadResult {
  hash: string;
  url: string;
}

export class SimpleIPFSService {
  private static instance: SimpleIPFSService;
  
  static getInstance(): SimpleIPFSService {
    if (!SimpleIPFSService.instance) {
      SimpleIPFSService.instance = new SimpleIPFSService();
    }
    return SimpleIPFSService.instance;
  }

  // IPFS gateways for upload
  private uploadGateways = [
    'https://ipfs.infura.io:5001/api/v0/add',
    'https://ipfs.io/api/v0/add',
    'https://gateway.pinata.cloud/api/v0/add'
  ];

  // IPFS gateways for retrieval
  private retrievalGateways = [
    'https://ipfs.io/ipfs/',
    'https://gateway.pinata.cloud/ipfs/',
    'https://cloudflare-ipfs.com/ipfs/',
    'https://dweb.link/ipfs/'
  ];

  // Upload file to IPFS via public gateway
  async upload(file: File): Promise<IPFSUploadResult> {
    // Validate file
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      throw new Error('File too large for IPFS upload (max 10MB)');
    }

    let lastError: Error | null = null;

    for (const gateway of this.uploadGateways) {
      try {
        console.log(`Trying IPFS upload to ${gateway}...`);

        const formData = new FormData();
        formData.append('file', file);

        // Add timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

        const response = await fetch(gateway, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Gateway ${gateway} failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        const hash = result.Hash || result.hash || result.cid || result.IpfsHash;

        if (!hash) {
          throw new Error('Invalid response from IPFS gateway - no hash returned');
        }

        const url = this.getIPFSURL(hash);

        console.log(`✅ File uploaded to IPFS via ${gateway}:`, hash);

        return {
          hash,
          url
        };
      } catch (error) {
        console.warn(`❌ Gateway ${gateway} failed:`, error);
        lastError = error as Error;
        continue;
      }
    }

    throw new Error(`All IPFS gateways failed. Last error: ${lastError?.message}`);
  }

  // Upload JSON data to IPFS
  async uploadJSON(data: any, filename: string = 'data.json'): Promise<IPFSUploadResult> {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const file = new File([blob], filename, { type: 'application/json' });
    
    return this.upload(file);
  }

  // Get IPFS URL with fallback gateways
  getIPFSURL(hash: string): string {
    return `${this.retrievalGateways[0]}${hash}`;
  }

  // Get all available IPFS URLs for a hash
  getAllIPFSUrls(hash: string): string[] {
    return this.retrievalGateways.map(gateway => `${gateway}${hash}`);
  }

  // Test IPFS connectivity
  async testConnection(): Promise<boolean> {
    try {
      // Try to upload a small test file
      const testFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      await this.upload(testFile);
      return true;
    } catch (error) {
      console.warn('IPFS connection test failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const simpleIPFS = SimpleIPFSService.getInstance();
