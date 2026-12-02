
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract AuditAnchor {
    address public owner;

    struct Batch {
        uint256 eventCount;
        uint256 timestamp;
        address submittedBy;
        bool exists;
    }

    mapping(bytes32 => Batch) public batches;

    event RootSubmitted(
        bytes32 indexed merkleRoot,
        uint256 eventCount,
        address indexed submittedBy,
        uint256 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function submitRoot(
        bytes32 merkleRoot,
        uint256 eventCount
    ) external onlyOwner {
        require(merkleRoot != bytes32(0), "Invalid Merkle root");
        require(eventCount > 0, "Empty batch");
        require(!batches[merkleRoot].exists, "Root already submitted");

        batches[merkleRoot] = Batch({
            eventCount: eventCount,
            timestamp: block.timestamp,
            submittedBy: msg.sender,
            exists: true
        });

        emit RootSubmitted(
            merkleRoot,
            eventCount,
            msg.sender,
            block.timestamp
        );
    }

    function verifyProof(
        bytes32[] calldata proof,
        bytes32 merkleRoot,
        bytes32 leaf
    ) external pure returns (bool) {
        bytes32 computedHash = leaf;

        for (uint256 i = 0; i < proof.length; i++) {
            bytes32 proofElement = proof[i];

            if (computedHash <= proofElement) {
                computedHash = keccak256(
                    abi.encodePacked(computedHash, proofElement)
                );
            } else {
                computedHash = keccak256(
                    abi.encodePacked(proofElement, computedHash)
                );
            }
        }

        return computedHash == merkleRoot;
    }

    function getBatch(
        bytes32 merkleRoot
    ) external view returns (Batch memory) {
        require(batches[merkleRoot].exists, "Batch not found");
        return batches[merkleRoot];
    }
}
