import { ethers } from 'ethers';

// Usage:
//   tsx scripts/grant-relayer.ts \
//     --adminPk 0x... \
//     --relayer 0x...

function getArg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return undefined;
}

async function main() {
  const RPC_URL = process.env.RPC_URL || 'https://forno.celo-sepolia.celo-testnet.org';
  const VOUCHER_REGISTRY = process.env.VOUCHER_REGISTRY_ADDRESS as `0x${string}`;
  const adminPk = getArg('adminPk');
  const relayerAddr = (getArg('relayer') || '').toLowerCase();

  if (!adminPk) throw new Error('Missing --adminPk');
  if (!relayerAddr || !relayerAddr.startsWith('0x')) throw new Error('Missing or invalid --relayer');
  if (!VOUCHER_REGISTRY) throw new Error('VOUCHER_REGISTRY_ADDRESS not set in env');

  const ABI = [
    'function grantRole(bytes32 role, address account) external',
    'function hasRole(bytes32 role, address account) view returns (bool)'
  ];

  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(adminPk, provider);
  const contract = new ethers.Contract(VOUCHER_REGISTRY, ABI, wallet);
  const RELAYER_ROLE = ethers.keccak256(ethers.toUtf8Bytes('RELAYER_ROLE'));

  const already: boolean = await contract.hasRole(RELAYER_ROLE, relayerAddr);
  if (already) {
    console.log('Relayer already has RELAYER_ROLE');
    return;
  }

  const tx = await contract.grantRole(RELAYER_ROLE, relayerAddr);
  console.log('grantRole tx sent:', tx.hash);
  await tx.wait();
  console.log('Relayer role granted.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


