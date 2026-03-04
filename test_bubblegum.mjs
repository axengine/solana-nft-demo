import { createTree } from '@metaplex-foundation/mpl-bubblegum';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { generateSigner } from '@metaplex-foundation/umi';

const umi = createUmi('https://api.devnet.solana.com');
const merkleTree = generateSigner(umi);
const result = createTree(umi, { merkleTree, maxDepth: 14, maxBufferSize: 64 });
console.log('Result type:', typeof result);
console.log('Has sendAndConfirm:', typeof result.sendAndConfirm);
console.log('Methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(result)));
