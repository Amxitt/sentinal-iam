
import { MerkleTree } from "merkletreejs";
import keccak256 from "keccak256";

export function generateMerkleTree(eventHashes: string[]) {
  if (eventHashes.length === 0) {
    throw new Error("EMPTY_MERKLE_TREE");
  }

  const leaves = eventHashes.map((hash) =>
    keccak256(Buffer.from(hash, "hex"))
  );

  const tree = new MerkleTree(leaves, keccak256, {
    sortPairs: true,
  });

  return {
    root: tree.getHexRoot(),
    tree,
    leaves,
  };
}

export function generateMerkleProof(
  eventHash: string,
  eventHashes: string[]
) {
  const { tree, leaves, root } = generateMerkleTree(eventHashes);

  const leaf = keccak256(Buffer.from(eventHash, "hex"));

  const leafExists = leaves.some((existingLeaf) =>
    existingLeaf.equals(leaf)
  );

  if (!leafExists) {
    throw new Error("EVENT_HASH_NOT_FOUND");
  }

  return {
    root,
    leaf: `0x${leaf.toString("hex")}`,
    proof: tree.getHexProof(leaf),
  };
}

export function verifyMerkleProof(
  eventHash: string,
  proof: string[],
  root: string
) {
  const leaf = keccak256(Buffer.from(eventHash, "hex"));

  const tree = new MerkleTree([], keccak256, {
    sortPairs: true,
  });

  return tree.verify(
    proof,
    leaf,
    root
  );
}
