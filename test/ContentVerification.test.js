const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ContentVerification", function () {
    let contentVerification;
    let owner, verifier1, author1, user1;
    let contentHash1;
    let ipfsHash1;

    beforeEach(async function () {
        // Get signers
        [owner, verifier1, author1, user1] = await ethers.getSigners();

        // Deploy ContentVerification contract
        const ContentVerification = await ethers.getContractFactory("ContentVerification");
        contentVerification = await ContentVerification.deploy();
        await contentVerification.deployed();

        // Set up test data
        contentHash1 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("test content 1"));
        ipfsHash1 = "QmTestHash1234567890abcdef";

        // Authorize verifier
        await contentVerification.setVerifierStatus(verifier1.address, true);
    });

    // Test 1: Contract Deployment
    it("1. Should deploy contract with correct initial settings", async function () {
        expect(await contentVerification.owner()).to.equal(owner.address);
        expect(await contentVerification.verificationFee()).to.equal(ethers.utils.parseEther("0.001"));
        expect(await contentVerification.minimumScore()).to.equal(75);
        expect(await contentVerification.nextContentId()).to.equal(1);
    });

    // Test 2: Content Registration
    it("2. Should register content successfully", async function () {
        const tx = await contentVerification.registerContent(
            contentHash1,
            ipfsHash1,
            author1.address
        );

        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "ContentRegistered");
        
        expect(event.args.contentId).to.equal(1);
        expect(event.args.author).to.equal(author1.address);
        expect(await contentVerification.nextContentId()).to.equal(2);
    });

    // Test 3: Verification Request
    it("3. Should request verification with correct fee", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        
        const fee = await contentVerification.verificationFee();
        const tx = await contentVerification.connect(user1).requestVerification(1, { value: fee });
        
        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "VerificationRequested");
        expect(event.args.contentId).to.equal(1);
        expect(event.args.requester).to.equal(user1.address);
    });

    // Test 4: Content Verification - Pass
    it("4. Should verify content with passing score", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        const fee = await contentVerification.verificationFee();
        await contentVerification.connect(user1).requestVerification(1, { value: fee });

        const methods = ["hash_check", "ipfs_verification"];
        const score = 85;

        const tx = await contentVerification.connect(verifier1).verifyContent(1, score, methods);
        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "VerificationCompleted");
        
        expect(event.args.isVerified).to.equal(true);
        expect(event.args.score).to.equal(score);
    });

    // Test 5: Content Verification - Fail
    it("5. Should fail verification with low score", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        const fee = await contentVerification.verificationFee();
        await contentVerification.connect(user1).requestVerification(1, { value: fee });

        const methods = ["basic_check"];
        const score = 60; // Below minimum of 75

        const tx = await contentVerification.connect(verifier1).verifyContent(1, score, methods);
        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "VerificationCompleted");
        
        expect(event.args.isVerified).to.equal(false);
        expect(event.args.score).to.equal(score);
    });

    // Test 6: Verifier Payment
    it("6. Should pay verifier correctly", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        const fee = await contentVerification.verificationFee();
        await contentVerification.connect(user1).requestVerification(1, { value: fee });

        const expectedPayment = fee.mul(90).div(100); // 90% to verifier
        const balanceBefore = await verifier1.getBalance();
        
        const tx = await contentVerification.connect(verifier1).verifyContent(1, 80, ["hash_check"]);
        const receipt = await tx.wait();
        const gasUsed = receipt.gasUsed.mul(tx.gasPrice);
        
        const balanceAfter = await verifier1.getBalance();
        const actualPayment = balanceAfter.sub(balanceBefore).add(gasUsed);

        expect(actualPayment).to.equal(expectedPayment);
    });

    // Test 7: Evidence Submission
    it("7. Should submit evidence successfully", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        
        const evidenceType = "ownership";
        const evidenceData = "QmEvidenceHash123";

        const tx = await contentVerification.connect(user1).submitEvidence(1, evidenceType, evidenceData);
        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "EvidenceSubmitted");
        
        expect(event.args.contentId).to.equal(1);
        expect(event.args.submitter).to.equal(user1.address);
        expect(event.args.evidenceType).to.equal(evidenceType);
    });

    // Test 8: Dispute System
    it("8. Should raise dispute with correct fee", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        const fee = await contentVerification.verificationFee();
        await contentVerification.connect(user1).requestVerification(1, { value: fee });
        await contentVerification.connect(verifier1).verifyContent(1, 80, ["hash_check"]);

        const disputeFee = fee.mul(2); // 2x verification fee
        
        const tx = await contentVerification.connect(user1).raiseDispute(1, { value: disputeFee });
        const receipt = await tx.wait();
        const event = receipt.events.find(e => e.event === "DisputeRaised");
        
        expect(event.args.contentId).to.equal(1);
        expect(event.args.challenger).to.equal(user1.address);
    });

    // Test 9: Admin Functions
    it("9. Should allow admin to authorize verifiers", async function () {
        const newVerifier = author1.address;
        
        await contentVerification.setVerifierStatus(newVerifier, true);
        expect(await contentVerification.isAuthorizedVerifier(newVerifier)).to.equal(true);

        await contentVerification.setVerifierStatus(newVerifier, false);
        expect(await contentVerification.isAuthorizedVerifier(newVerifier)).to.equal(false);
    });

    // Test 10: Query Functions
    it("10. Should get content verification details", async function () {
        await contentVerification.registerContent(contentHash1, ipfsHash1, author1.address);
        const fee = await contentVerification.verificationFee();
        await contentVerification.connect(user1).requestVerification(1, { value: fee });
        await contentVerification.connect(verifier1).verifyContent(1, 85, ["hash_check"]);

        const details = await contentVerification.getContentVerification(1);
        
        expect(details.contentHash).to.equal(contentHash1);
        expect(details.ipfsHash).to.equal(ipfsHash1);
        expect(details.author).to.equal(author1.address);
        expect(details.isVerified).to.equal(true);
        expect(details.score).to.equal(85);
        expect(details.verifier).to.equal(verifier1.address);
    });
}); 