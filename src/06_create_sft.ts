
import { getUmi } from './utils.js';
import { 
  createFungibleAsset, 
  mintV1,
  transferV1,
  TokenStandard,
  fetchMetadataFromSeeds,
} from '@metaplex-foundation/mpl-token-metadata';
import { 
  generateSigner, 
  percentAmount, 
  Umi, 
  PublicKey,
} from '@metaplex-foundation/umi';

/**
 * 创建 SFT (FungibleAsset)
 */
export const createSFT = async (umi: Umi, name: string, uri: string, amount: number) => {
  console.log(`正在创建 SFT (FungibleAsset): ${name}...`);
  const mint = generateSigner(umi);

  // 1. 创建 SFT
  await createFungibleAsset(umi, {
    mint,
    name,
    uri,
    sellerFeeBasisPoints: percentAmount(5),
  }).sendAndConfirm(umi);

  // 2. 探测标准 (Metadata)
  console.log(`正在验证链上元数据...`);
  const metadata = await fetchMetadataFromSeeds(umi, { mint: mint.publicKey });
  const actualStandard = metadata.tokenStandard.__option === 'Some' 
    ? metadata.tokenStandard.value 
    : TokenStandard.FungibleAsset;

  console.log(`资产标准探测结果: ${actualStandard} (1 为 FungibleAsset/SFT)`);

  // 3. 铸造副本
  await mintV1(umi, {
    mint: mint.publicKey,
    amount: amount,
    tokenOwner: umi.identity.publicKey,
    tokenStandard: actualStandard as any,
  }).sendAndConfirm(umi);

  console.log(`SFT 创建并铸造 ${amount} 个副本成功！地址: ${mint.publicKey}`);
  return mint.publicKey;
};

/**
 * 转移 SFT
 */
export const transferSFT = async (umi: Umi, mint: PublicKey, destination: PublicKey, amount: number) => {
  console.log(`正在分析资产以执行转移: ${mint}...`);
  
  const metadata = await fetchMetadataFromSeeds(umi, { mint });
  const actualStandard = metadata.tokenStandard.__option === 'Some' 
    ? metadata.tokenStandard.value 
    : TokenStandard.FungibleAsset;

  console.log(`资产标准类型: ${actualStandard}`);

  await transferV1(umi, {
    mint,
    authority: umi.identity,
    tokenOwner: umi.identity.publicKey,
    destinationOwner: destination,
    amount: amount,
    tokenStandard: actualStandard as any,
  }).sendAndConfirm(umi);

  console.log(`转移 ${amount} 个成功！`);
};

const runTest = async () => {
  const umi = await getUmi();
  const testName = "ERC1155 Style SFT";
  const testUri = "https://example.com/sft.json";

  const mintAddress = await createSFT(umi, testName, testUri, 50);

  const receiver = generateSigner(umi).publicKey;
  console.log(`目标接收者: ${receiver}`);
  await transferSFT(umi, mintAddress, receiver, 10);
};

runTest().catch(console.error);
