// IPFS service for decentralized storage
// Using free IPFS services: Pinata, Web3.Storage, or local IPFS

export interface IPFSUploadResult {
  hash: string;
  url: string;
}

// Free IPFS services configuration
const IPFS_GATEWAYS = [
  'https://gateway.pinata.cloud/ipfs/',
  'https://ipfs.io/ipfs/',
  'https://cloudflare-ipfs.com/ipfs/',
  'https://dweb.link/ipfs/'
];

// Storacha (formerly Web3.Storage) - free tier: 5GB
const STORACHA_TOKEN = process.env.NEXT_PUBLIC_STORACHA_TOKEN || '';

// Pinata (free tier: 1GB)
const PINATA_API_KEY = process.env.NEXT_PUBLIC_PINATA_API_KEY || '';
const PINATA_SECRET_KEY = process.env.NEXT_PUBLIC_PINATA_SECRET_KEY || '';

export class IPFSService {
  private static instance: IPFSService;
  
  static getInstance(): IPFSService {
    if (!IPFSService.instance) {
      IPFSService.instance = new IPFSService();
    }
    return IPFSService.instance;
  }

  // Upload to IPFS using Storacha (formerly Web3.Storage) - free
  async uploadToStoracha(file: File): Promise<IPFSUploadResult> {
    if (!STORACHA_TOKEN) {
      throw new Error('Storacha token not configured');
    }

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('https://api.storacha.network/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${STORACHA_TOKEN}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Storacha upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      const hash = result.cid;
      
      return {
        hash,
        url: this.getIPFSURL(hash)
      };
    } catch (error) {
      console.error('Storacha upload error:', error);
      throw error;
    }
  }

  // Upload to IPFS using Pinata (free)
  async uploadToPinata(file: File): Promise<IPFSUploadResult> {
    if (!PINATA_API_KEY || !PINATA_SECRET_KEY) {
      throw new Error('Pinata credentials not configured');
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('pinataMetadata', JSON.stringify({
        name: file.name,
        keyvalues: {
          app: 'KoboFlow',
          type: 'product-image'
        }
      }));

      const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: {
          'pinata_api_key': PINATA_API_KEY,
          'pinata_secret_api_key': PINATA_SECRET_KEY,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Pinata upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      const hash = result.IpfsHash;
      
      return {
        hash,
        url: this.getIPFSURL(hash)
      };
    } catch (error) {
      console.error('Pinata upload error:', error);
      throw error;
    }
  }

  // Upload to public IPFS via gateway
  async uploadToPublicIPFS(file: File): Promise<IPFSUploadResult> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      // Use public IPFS gateway for upload
      const response = await fetch('https://ipfs.infura.io:5001/api/v0/add', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Public IPFS upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      const hash = result.Hash;
      
      return {
        hash,
        url: this.getIPFSURL(hash)
      };
    } catch (error) {
      console.error('Public IPFS upload error:', error);
      throw error;
    }
  }

  // Upload to local IPFS node (if available)
  async uploadToLocalIPFS(file: File): Promise<IPFSUploadResult> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:5001/api/v0/add', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Local IPFS upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      const hash = result.Hash;
      
      return {
        hash,
        url: this.getIPFSURL(hash)
      };
    } catch (error) {
      console.error('Local IPFS upload error:', error);
      throw error;
    }
  }

  // Main upload method - tries multiple services
  async upload(file: File): Promise<IPFSUploadResult> {
    const uploadMethods = [
      () => this.uploadToPublicIPFS(file),
      () => this.uploadToStoracha(file),
      () => this.uploadToPinata(file),
      () => this.uploadToLocalIPFS(file)
    ];

    for (const method of uploadMethods) {
      try {
        return await method();
      } catch (error) {
        console.warn('Upload method failed, trying next:', error);
        continue;
      }
    }

    throw new Error('All IPFS upload methods failed');
  }

  // Get IPFS URL with fallback gateways
  getIPFSURL(hash: string): string {
    const gateway = IPFS_GATEWAYS[0]; // Use first gateway as primary
    return `${gateway}${hash}`;
  }

  // Get all available IPFS URLs for a hash
  getAllIPFSUrls(hash: string): string[] {
    return IPFS_GATEWAYS.map(gateway => `${gateway}${hash}`);
  }

  // Upload JSON data to IPFS
  async uploadJSON(data: any, filename: string = 'data.json'): Promise<IPFSUploadResult> {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const file = new File([blob], filename, { type: 'application/json' });
    
    return this.upload(file);
  }
}

// Export singleton instance
export const ipfsService = IPFSService.getInstance();
