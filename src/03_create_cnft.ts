
import { getUmi } from './utils.js';
import {
  createTree,
  mintV1,
  transfer,
  getAssetWithProof,
  findLeafAssetIdPda,
} from '@metaplex-foundation/mpl-bubblegum';
import {
  generateSigner,
  publicKey,
  Umi,
  PublicKey,
  none,
} from '@metaplex-foundation/umi';

/**
 * 创建一个 Merkle Tree 账户，用于存储压缩 NFT
 */
export const createCompressedTree = async (umi: Umi) => {
  console.log("正在创建 Merkle Tree 账户...");
  const merkleTree = generateSigner(umi);

  // 设置树的大小：14层深度可以支持 2^14 = 16,384 个 NFT
  const tx = await createTree(umi, {
    merkleTree,
    maxDepth: 14,
    maxBufferSize: 64,
  });
  await tx.sendAndConfirm(umi);

  console.log(`Merkle Tree 已创建: ${merkleTree.publicKey}`);
  return merkleTree.publicKey;
};

/**
 * 在指定的 Merkle Tree 下铸造一个压缩 NFT
 */
export const mintCompressedNft = async (umi: Umi, merkleTree: PublicKey, name: string, uri: string) => {
  console.log(`正在 Tree ${merkleTree} 中铸造 cNFT...`);

  const tx = await mintV1(umi, {
    leafOwner: umi.identity.publicKey,
    merkleTree,
    metadata: {
      name,
      uri,
      sellerFeeBasisPoints: 500,
      collection: none(),
      creators: [
        { address: umi.identity.publicKey, verified: true, share: 100 },
      ],
    },
  });
  await tx.sendAndConfirm(umi);

  console.log("cNFT 铸造成功！");
};

/**
 * 转移 cNFT (需要通过 RPC 获取 Proof)
 */
export const transferCompressedNft = async (umi: Umi, assetId: PublicKey, receiver: PublicKey) => {
  console.log(`正在转移 cNFT ${assetId} 到 ${receiver}...`);

  // 从支持 DAS 的 RPC 获取 Asset 及其 Proof (Helius 支持此功能)
  const assetWithProof = await getAssetWithProof(umi, assetId);

  const tx = await transfer(umi, {
    ...assetWithProof,
    leafOwner: umi.identity.publicKey,
    newLeafOwner: receiver,
  });
  await tx.sendAndConfirm(umi);

  console.log("cNFT 转移确认。");
};

// 模拟测试流程
const runTest = async () => {
  const umi = await getUmi();
  const testName = "My First cNFT";
  const testUri = "https://example.com/cnft.json";

  // 1. 创建 Tree
  console.log("--- 第一步：创建 Merkle Tree ---");
  const treeAddress = await createCompressedTree(umi);

  // 2. 铸造 cNFT
  // 注意：cNFT 没有直接的 Mint 地址，它的 ID 是根据 leaf index 生成的
  console.log("--- 第二步：铸造 cNFT ---");
  await mintCompressedNft(umi, treeAddress, testName, testUri);

  // 3. 获取刚刚铸造的 cNFT ID
  // 在实际应用中，通常通过 DAS API 搜索钱包拥有的 NFT。
  // 在本测试中，我们获取刚刚在 tree 索引为 0 位置生成的 Asset ID
  const [assetId] = findLeafAssetIdPda(umi, { merkleTree: treeAddress, leafIndex: 0 });
  console.log(`生成的 Asset ID (cNFT): ${assetId}`);

  // 4. 等待 RPC 索引更新 (cNFT 的异步性)
  console.log("等待 10 秒以确保 RPC 索引了新铸造的 cNFT...");
  await new Promise(resolve => setTimeout(resolve, 10000));

  // 5. 转移 cNFT
  console.log("--- 第三步：转移 cNFT ---");
  const receiver = generateSigner(umi).publicKey;
  console.log(`接收者地址: ${receiver}`);

  try {
    await transferCompressedNft(umi, assetId, receiver);
    console.log("cNFT 转移验证成功！");
  } catch (err) {
    console.error("转移失败 (可能是索引还未同步，请重试):", err);
  }
};

runTest().catch(console.error);

/*
钱包地址: CUQXQzjbfS1SBS2WrrMraDAXivQpgJD8bnKdDqXprKLV
--- 第一步：创建 Merkle Tree ---
正在创建 Merkle Tree 账户...
Merkle Tree 已创建: fnsrKkLRFbEYsZ1MqLQGJ4hjYuVeYq4i9dtosyKt6sG
--- 第二步：铸造 cNFT ---
正在 Tree fnsrKkLRFbEYsZ1MqLQGJ4hjYuVeYq4i9dtosyKt6sG 中铸造 cNFT...
cNFT 铸造成功！
生成的 Asset ID (cNFT): 2EPpwkBp6peaWewcJuWESUGF1aBia9MHQ7RKvUiCiaqR
等待 10 秒以确保 RPC 索引了新铸造的 cNFT...
--- 第三步：转移 cNFT ---
接收者地址: A8VaFah3vtRRje2cBRtbsvY38536dDjrfdziZtRaEnwU
正在转移 cNFT 2EPpwkBp6peaWewcJuWESUGF1aBia9MHQ7RKvUiCiaqR 到 A8VaFah3vtRRje2cBRtbsvY38536dDjrfdziZtRaEnwU...
cNFT 转移确认。
cNFT 转移验证成功！
*/