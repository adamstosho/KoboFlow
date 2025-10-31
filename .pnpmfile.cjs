module.exports = {
  hooks: {
    readPackage(pkg) {
      // Allow build scripts for Celo and crypto packages
      if (pkg.name === '@celo/react-celo' || 
          pkg.name === 'keccak' || 
          pkg.name === 'secp256k1' || 
          pkg.name === 'web3' ||
          pkg.name === 'bufferutil' ||
          pkg.name === 'utf-8-validate') {
        pkg.scripts = pkg.scripts || {};
      }
      return pkg;
    }
  }
};

