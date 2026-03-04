
import {
  createNft,
  TokenStandard,
  transferV1,
} from '@metaplex-foundation/mpl-token-metadata';
import {
  generateSigner,
  percentAmount,
  publicKey,
} from '@metaplex-foundation/umi';
import { findAssociatedTokenPda } from '@metaplex-foundation/mpl-toolbox';
import { getUmi } from './utils.js';


async function createNFT() {
  const umi = await getUmi();

  // 1. 生成 NFT 的 Mint 账户 (相当于 ERC721 的唯一 Token ID)
  const mint = generateSigner(umi);

  console.log("正在创建 Legacy NFT...");
  console.log(`Mint 地址: ${mint.publicKey}`);//7dHwsjSNqBboiJvsCbRVtXzvsoNcZEf4kcAjj1rKUeW8

  // 2. 发行 NFT (包含 Metadata 和 Master Edition)
  // 这是 Metaplex 的单交易封装，实际底层包含：
  // Create Mint, Create Metadata, Create Master Edition
  try {
    const result = await createNft(umi, {
      mint,
      name: 'Gemini CLI Test NFT',
      symbol: 'GMNI',
      uri: 'https://arweave.net/123', // 这里模拟一个 Metadata JSON 地址
      sellerFeeBasisPoints: percentAmount(5.5), // 5.5% 创作者版税
      tokenStandard: TokenStandard.NonFungible, // 显式定义为非同质化代币
    }).sendAndConfirm(umi);

    console.log("NFT 发行成功!", result.signature.toString());
  } catch (error) {
    console.error("发行失败:", error);
  }
}


async function transferNFT(mint = publicKey('7dHwsjSNqBboiJvsCbRVtXzvsoNcZEf4kcAjj1rKUeW8')) {
  const umi = await getUmi();
  const recipient = publicKey('FfwKCSDfeQvXPfApmTvmEEwiRZJpbe7uuRsFFZKhQ4RZ');

  const sourceAta = findAssociatedTokenPda(umi, { mint, owner: umi.identity.publicKey });
  const destAta = findAssociatedTokenPda(umi, { mint, owner: recipient });

  console.log(`正在转移 NFT ${mint} 到 ${recipient}...`);

  const res = await transferV1(umi, {
    mint,
    authority: umi.identity,
    tokenOwner: umi.identity.publicKey,
    destinationOwner: recipient,
    tokenStandard: TokenStandard.NonFungible,
  }).sendAndConfirm(umi);

  console.log('NFT 转移成功,signature:', res.signature.toString());
}

transferNFT();
