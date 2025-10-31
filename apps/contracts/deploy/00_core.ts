import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deployCore: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts, ethers } = hre;
  const { deploy, log } = deployments;
  const { deployer, admin } = await getNamedAccounts();

  log("Deploying core contracts...");

  // Deploy MerchantEscrow
  const merchantEscrow = await deploy("MerchantEscrow", {
    from: deployer,
    args: [],
    log: true,
    waitConfirmations: 1,
  });

  // Deploy RelayerRegistry
  const relayerRegistry = await deploy("RelayerRegistry", {
    from: deployer,
    args: [],
    log: true,
    waitConfirmations: 1,
  });

  // Deploy VoucherRegistry
  const voucherRegistry = await deploy("VoucherRegistry", {
    from: deployer,
    args: [merchantEscrow.address, relayerRegistry.address],
    log: true,
    waitConfirmations: 1,
  });

  // Deploy Aggregator
  const aggregator = await deploy("Aggregator", {
    from: deployer,
    args: [merchantEscrow.address, relayerRegistry.address],
    log: true,
    waitConfirmations: 1,
  });

  // Grant roles
  const merchantEscrowContract = await ethers.getContractAt("MerchantEscrow", merchantEscrow.address);
  const relayerRegistryContract = await ethers.getContractAt("RelayerRegistry", relayerRegistry.address);
  const voucherRegistryContract = await ethers.getContractAt("VoucherRegistry", voucherRegistry.address);
  const aggregatorContract = await ethers.getContractAt("Aggregator", aggregator.address);

  // Grant ADMIN_ROLE to admin
  await merchantEscrowContract.grantRole(await merchantEscrowContract.ADMIN_ROLE(), admin);
  await relayerRegistryContract.grantRole(await relayerRegistryContract.ADMIN_ROLE(), admin);
  await voucherRegistryContract.grantRole(await voucherRegistryContract.ADMIN_ROLE(), admin);
  await aggregatorContract.grantRole(await aggregatorContract.ADMIN_ROLE(), admin);

  // Grant RELAYER_ROLE to VoucherRegistry and Aggregator
  await merchantEscrowContract.grantRole(await merchantEscrowContract.RELAYER_ROLE(), voucherRegistry.address);
  await merchantEscrowContract.grantRole(await merchantEscrowContract.RELAYER_ROLE(), aggregator.address);

  // Grant RELAYER_ROLE to admin (for testing)
  await voucherRegistryContract.grantRole(await voucherRegistryContract.RELAYER_ROLE(), admin);
  await aggregatorContract.grantRole(await aggregatorContract.RELAYER_ROLE(), admin);

  log("Core contracts deployed successfully!");
  log(`MerchantEscrow: ${merchantEscrow.address}`);
  log(`RelayerRegistry: ${relayerRegistry.address}`);
  log(`VoucherRegistry: ${voucherRegistry.address}`);
  log(`Aggregator: ${aggregator.address}`);

  // Export addresses for other scripts
  return {
    merchantEscrow: merchantEscrow.address,
    relayerRegistry: relayerRegistry.address,
    voucherRegistry: voucherRegistry.address,
    aggregator: aggregator.address,
  };
};

export default deployCore;
deployCore.tags = ["core"];
deployCore.dependencies = [];