
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { keypairIdentity, createSignerFromKeypair } from '@metaplex-foundation/umi';
import { mplTokenMetadata } from '@metaplex-foundation/mpl-token-metadata';
import { mplCore } from '@metaplex-foundation/mpl-core';
import { mplBubblegum } from '@metaplex-foundation/mpl-bubblegum';
import fs from 'fs';

export const getUmi = async (rpcUrl: string = 'https://devnet.helius-rpc.com/?api-key=2a2801e6-9c17-4688-a8d1-ef5d6f6b1bbd') => {
  const umi = createUmi(rpcUrl)
    .use(mplTokenMetadata()) // legacy
    .use(mplCore()) // for mpl core
    .use(mplBubblegum());// for cNFT

  // 加载本地钱包
  const walletFile = '/Users/axe/.config/solana/id.json';
  const secretKey = JSON.parse(fs.readFileSync(walletFile, 'utf-8'));
  const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(secretKey));
  const user = createSignerFromKeypair(umi, keypair);
  umi.use(keypairIdentity(user));

  console.log(`钱包地址: ${user.publicKey}`);
  // console.log("正在从 devnet 申请 Airdrop...");

  // try {
  //   await umi.rpc.airdrop(user.publicKey, { basisPoints: BigInt(1 * 10 ** 9), identifier: "SOL", decimals: 9 });
  //   console.log("Airdrop 成功!");
  // } catch (e) {
  //   console.log("Airdrop 失败:", e);
  // }

  return umi;
};
