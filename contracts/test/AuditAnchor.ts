import { expect } from "chai";
import { network } from "hardhat";
import { beforeEach, describe, it } from "mocha";
import { keccak256, toUtf8Bytes, concat } from "ethers";

const { ethers } = await network.connect();

describe("AuditAnchor", function () {
  let auditAnchor: any;
  let owner: any;
  let otherAccount: any;

  const eventCount = 2;

  let leafA: string;
  let leafB: string;
  let merkleRoot: string;

  beforeEach(async function () {
    const connection = await network.connect();
    const signers = await connection.ethers.getSigners();

    owner = signers[0];
    otherAccount = signers[1];

    const AuditAnchor = await connection.ethers.getContractFactory(
      "AuditAnchor"
    );

    auditAnchor = await AuditAnchor.deploy();
    await auditAnchor.waitForDeployment();

    leafA = ethers.keccak256(ethers.toUtf8Bytes("event-a"));
    leafB = ethers.keccak256(ethers.toUtf8Bytes("event-b"));

    const [left, right] =
      BigInt(leafA) < BigInt(leafB)
        ? [leafA, leafB]
        : [leafB, leafA];

   merkleRoot = keccak256(concat([left, right]));
  });

  it("should allow the owner to submit a Merkle root", async function () {
    await expect(
      auditAnchor.submitRoot(merkleRoot, eventCount)
    ).to.emit(auditAnchor, "RootSubmitted");

    const batch = await auditAnchor.getBatch(merkleRoot);

    expect(batch.eventCount).to.equal(eventCount);
    expect(batch.exists).to.equal(true);
    expect(batch.submittedBy).to.equal(owner.address);
  });

  it("should reject submissions from non-owners", async function () {
    await expect(
      auditAnchor.connect(otherAccount).submitRoot(merkleRoot, eventCount)
    ).to.be.revertedWith("Not authorized");
  });

  it("should reject duplicate Merkle roots", async function () {
    await auditAnchor.submitRoot(merkleRoot, eventCount);

    await expect(
      auditAnchor.submitRoot(merkleRoot, eventCount)
    ).to.be.revertedWith("Root already submitted");
  });

  it("should reject empty batches", async function () {
    await expect(
      auditAnchor.submitRoot(merkleRoot, 0)
    ).to.be.revertedWith("Empty batch");
  });

  it("should verify a valid Merkle proof", async function () {
    await auditAnchor.submitRoot(merkleRoot, eventCount);

    const isValid = await auditAnchor.verifyProof(
      [leafB],
      merkleRoot,
      leafA
    );

    expect(isValid).to.equal(true);
  });

  it("should reject an invalid Merkle proof", async function () {
        const invalidLeaf = keccak256(
    toUtf8Bytes("tampered-event")
    );

    const isValid = await auditAnchor.verifyProof(
      [leafB],
      merkleRoot,
      invalidLeaf
    );

    expect(isValid).to.equal(false);
  });
});
