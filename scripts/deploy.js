const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting ContentVerification contract deployment...");
  
  // Deploy the ContentVerification contract
  const ContentVerification = await hre.ethers.getContractFactory("ContentVerification");
  const contentVerification = await ContentVerification.deploy();

  await contentVerification.deployed();

  console.log("✅ ContentVerification deployed to:", contentVerification.address);
  console.log("📄 Deployment transaction hash:", contentVerification.deployTransaction.hash);
  console.log("⛽ Gas used:", contentVerification.deployTransaction.gasLimit.toString());
  console.log("🔗 Block number:", contentVerification.deployTransaction.blockNumber || "pending");

  // Save the address to addresses.txt
  const addressFile = path.join(__dirname, "..", "addresses.txt");
  const addressEntry = `\nContentVerification deployed to: ${contentVerification.address}`;
  const deploymentInfo = `Deployment tx: ${contentVerification.deployTransaction.hash}`;
  const timestamp = `Deployed at: ${new Date().toISOString()}`;
  
  try {
    fs.appendFileSync(addressFile, `${addressEntry}\n${deploymentInfo}\n${timestamp}\n\n`);
    console.log("💾 Contract address saved to addresses.txt");
  } catch (error) {
    console.error("❌ Failed to save address to file:", error.message);
  }

  console.log("🎉 ContentVerification deployment completed successfully!");
  
  return {
    contractAddress: contentVerification.address,
    transactionHash: contentVerification.deployTransaction.hash
  };
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});

