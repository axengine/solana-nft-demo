import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { keypairIdentity, createSignerFromKeypair } from '@metaplex-foundation/umi';
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata';
import { mplCore } from '@metaplex-foundation/mpl-core';
import { mplBubblegum } from '@metaplex-foundation/mpl-bubblegum';
import { mplToolbox } from '@metaplex-foundation/mpl-toolbox';
import fs from 'fs';

export const getUmi = async (rpcUrl: string = 'https://devnet.helius-rpc.com/?api-key=2a2801e6-9c17-4688-a8d1-ef5d6f6b1bbd') => {
  const umi = createUmi(rpcUrl)
    .use(mplTokenMetadata())
    .use(mplCore())
    .use(mplBubblegum())
    .use(mplToolbox());

  // 加载本地钱包
  const walletFile = '/Users/axe/.config/solana/id.json';
  const secretKey = JSON.parse(fs.readFileSync(walletFile, 'utf-8'));
  const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(secretKey));
  const user = createSignerFromKeypair(umi, keypair);
  umi.use(keypairIdentity(user));

  return umi;
};
