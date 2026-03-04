import { getUmi } from './utils.js';
import {
  createV1,
  fetchAssetV1,
  transferV1,
  createCollectionV1,
  fetchCollectionV1
} from '@metaplex-foundation/mpl-core';
import { generateSigner, percentAmount, Umi, PublicKey, publicKey } from '@metaplex-foundation/umi';

/**
 * 创建 Metaplex Core NFT
 * @param umi Umi 实例
 * @param name NFT 名称
 * @param uri Metadata JSON 链接
 * @returns 返回创建的 Asset Signer
 */
export const createCoreNft = async (umi: Umi, name: string, uri: string) => {
  // 1. 先创建一个 Collection (Core NFT 推荐有 Collection)
  const collectionSigner = generateSigner(umi);
  console.log(`正在创建 Collection: ${collectionSigner.publicKey}`);

  await createCollectionV1(umi, {
    collection: collectionSigner,
    name: `${name} Collection`,
    uri: uri,
  }).sendAndConfirm(umi);

  const collection = await fetchCollectionV1(umi, collectionSigner.publicKey);

  // 2. 创建 Asset
  const assetSigner = generateSigner(umi);
  console.log(`正在创建 Core Asset: ${assetSigner.publicKey}`);

  await createV1(umi, {
    asset: assetSigner,
    collection: collection,
    name: name,
    uri: uri,
    sellerFeeBasisPoints: percentAmount(5), // 5% 版税
  }).sendAndConfirm(umi);

  return assetSigner;
};

/**
 * 转移 Metaplex Core NFT
 * @param umi Umi 实例
 * @param assetAddress Asset 的公钥地址
 * @param destination 接收者公钥地址
 */
export const transferCoreNft = async (umi: Umi, assetAddress: PublicKey, destination: PublicKey) => {
  console.log(`正在转移 Asset ${assetAddress} 到 ${destination}...`);

  const asset = await fetchAssetV1(umi, assetAddress);

  // 如果 Asset 属于一个 Collection，必须传入 collection 地址
  const collectionAddress = asset.updateAuthority.type === 'Collection'
    ? asset.updateAuthority.address
    : undefined;

  const result = await transferV1(umi, {
    asset,
    newOwner: destination,
    collection: collectionAddress,
  }).sendAndConfirm(umi);

  console.log("转移指令已确认。", result.signature.toString());
};
// 模拟测试流程
const runTest = async () => {
  const umi = await getUmi();
  const testName = "My Core NFT";
  const testUri = "https://example.com/core-nft.json";

  // 1. 创建
  console.log("\n--- 开始测试：创建 Core NFT ---");
  const assetSigner = await createCoreNft(umi, testName, testUri);
  let asset = await fetchAssetV1(umi, assetSigner.publicKey);
  console.log(`创建成功！当前所有者: ${asset.owner}`);

  // 2. 转移
  console.log("\n--- 开始测试：转移 Core NFT ---");
  const receiver = generateSigner(umi).publicKey;
  console.log(`接收者地址: ${receiver}`);
  await transferCoreNft(umi, assetSigner.publicKey, receiver);

  // 3. 验证
  asset = await fetchAssetV1(umi, assetSigner.publicKey);
  console.log(`转移验证：新所有者为 ${asset.owner}`);
  console.log(`结果: ${asset.owner === receiver ? "成功" : "失败"}`);
};

// runTest().catch(console.error);


const runTransfer = async () => {
  const umi = await getUmi();
  const assetAddress = publicKey("CDYkMdpcpmoG43KAGLubp7Ks2DJ1nEt89Aqsdad61QwG");
  const receiver = publicKey('FfwKCSDfeQvXPfApmTvmEEwiRZJpbe7uuRsFFZKhQ4RZ');

  await transferCoreNft(umi, assetAddress, receiver);
  const asset = await fetchAssetV1(umi, assetAddress);
  console.log(`转移验证：新所有者为 ${asset.owner}`);
}
runTransfer().catch(console.error);

/*
钱包地址: CUQXQzjbfS1SBS2WrrMraDAXivQpgJD8bnKdDqXprKLV

--- 开始测试：创建 Core NFT ---
正在创建 Collection: BRKgsUJud371RLCaxyJXmKfby1d9cK6NNeBUctqmGLfM
正在创建 Core Asset: CDYkMdpcpmoG43KAGLubp7Ks2DJ1nEt89Aqsdad61QwG
创建成功！当前所有者: CUQXQzjbfS1SBS2WrrMraDAXivQpgJD8bnKdDqXprKLV
*/