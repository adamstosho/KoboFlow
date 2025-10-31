import { task } from "hardhat/config";

task("relayer:status", "Print relayer registry status")
  .addParam("registry", "RelayerRegistry address")
  .addParam("relayer", "Relayer address")
  .setAction(async (args, hre) => {
    const rr = await hre.ethers.getContractAt("RelayerRegistry", args.registry);
    const isAllowed = await rr.isRelayerAllowed(args.relayer).catch(() => false);
    let feeBps: string | number = "n/a";
    try { feeBps = (await rr.getRelayerFeeBps(args.relayer)).toString(); } catch {}
    console.log(JSON.stringify({ registry: args.registry, relayer: args.relayer, isAllowed, feeBps }, null, 2));
  });

task("relayer:register", "Register relayer with fee bps (admin only)")
  .addParam("registry", "RelayerRegistry address")
  .addParam("relayer", "Relayer address")
  .addParam("fee", "Fee bps, e.g. 100 = 1%")
  .setAction(async (args, hre) => {
    const [signer] = await hre.ethers.getSigners();
    const rr = await hre.ethers.getContractAt("RelayerRegistry", args.registry, signer);
    const tx = await rr.registerRelayer(args.relayer, Number(args.fee));
    console.log(`tx: ${tx.hash}`);
    await tx.wait(1);
  });

task("relayer:update", "Update relayer fee and active status (admin only)")
  .addParam("registry", "RelayerRegistry address")
  .addParam("relayer", "Relayer address")
  .addParam("fee", "Fee bps")
  .addParam("active", "true/false")
  .setAction(async (args, hre) => {
    const [signer] = await hre.ethers.getSigners();
    const rr = await hre.ethers.getContractAt("RelayerRegistry", args.registry, signer);
    const tx = await rr.updateRelayer(args.relayer, Number(args.fee), String(args.active).toLowerCase() === 'true');
    console.log(`tx: ${tx.hash}`);
    await tx.wait(1);
  });

task("roles:admins", "Print ADMIN_ROLE holders for core contracts")
  .addParam("escrow", "MerchantEscrow address")
  .addParam("registry", "RelayerRegistry address")
  .addParam("voucher", "VoucherRegistry address")
  .addParam("aggregator", "Aggregator address")
  .setAction(async (args, hre) => {
    const { ethers } = hre;
    const esc = await ethers.getContractAt("MerchantEscrow", args.escrow);
    const reg = await ethers.getContractAt("RelayerRegistry", args.registry);
    const v = await ethers.getContractAt("VoucherRegistry", args.voucher);
    const a = await ethers.getContractAt("Aggregator", args.aggregator);
    const ADMIN = await esc.ADMIN_ROLE();
    const getAdmin = async (c: any, name: string) => ({ name, adminRole: ADMIN, contract: c.target });
    console.log(JSON.stringify({
      escrow: await getAdmin(esc, 'MerchantEscrow'),
      relayerRegistry: await getAdmin(reg, 'RelayerRegistry'),
      voucherRegistry: await getAdmin(v, 'VoucherRegistry'),
      aggregator: await getAdmin(a, 'Aggregator'),
    }, null, 2));
  });


