import { getUmi } from './utils.js';
import {
  createNft,
  createProgrammableNft,
  transferV1,
  TokenStandard,
  fetchDigitalAsset,
} from '@metaplex-foundation/mpl-token-metadata';
import {
  generateSigner,
  percentAmount,
  none,
  Umi,
  PublicKey,
  publicKey,
} from '@metaplex-foundation/umi';

/**
 * 使用 createNft 高级指令创建并铸造 pNFT
 */
export const createProgrammableNFT = async (umi: Umi, name: string, uri: string) => {
  console.log(`正在创建并铸造 pNFT: ${name}...`);
  const mint = generateSigner(umi);

  await createProgrammableNft(umi, {
    mint,
    name,
    uri,
    sellerFeeBasisPoints: percentAmount(5.5),
    // tokenStandard: TokenStandard.ProgrammableNonFungible,
    ruleSet: none(),
  }).sendAndConfirm(umi);

  console.log(`pNFT 创建成功！地址: ${mint.publicKey}`);
  return mint.publicKey;
};

/**
 * 转移 pNFT - 终极稳健版
 * 通过先 fetch 资产信息，确保 Umi 拥有推导 Token Record 所需的所有上下文
 */
export const transferProgrammableNFT = async (umi: Umi, mint: PublicKey, destination: PublicKey) => {
  console.log(`正在抓取资产数据以准备转移: ${mint}...`);

  // 1. 获取完整的数字资产信息 (包括 Metadata 和 Edition)
  const asset = await fetchDigitalAsset(umi, mint);
  console.log(`资产已确认，标准类型: ${asset.metadata.tokenStandard.__option === 'Some' ? asset.metadata.tokenStandard.value : 'Unknown'}`);

  console.log(`执行转移到: ${destination}...`);

  // 2. 传递整个 asset 对象，Umi 会自动解析并推导出所有的 Token Record PDAs
  await transferV1(umi, {
    mint: asset.publicKey,
    authority: umi.identity,
    tokenOwner: umi.identity.publicKey,
    destinationOwner: destination,
    amount: 1,
    tokenStandard: TokenStandard.ProgrammableNonFungible,
  }).sendAndConfirm(umi);

  console.log("pNFT 转移成功！");
};

const runTest = async () => {
  const umi = await getUmi();

  const testName = "Final pNFT Test";
  const testUri = "https://example.com/pnft.json";

  // 1. 创建并铸造
  const mintAddress = await createProgrammableNFT(umi, testName, testUri);

  // const mintAddress = publicKey("9tMtVuZMtQcujU5BJ2SLPUgX3Fhm6cF72atakPQbUX53")
  // 2. 转移
  const receiver = generateSigner(umi).publicKey;
  console.log(`随机接收者: ${receiver}`);

  try {
    await transferProgrammableNFT(umi, mintAddress, receiver);
    console.log("\n恭喜！pNFT 全流程测试成功！");
  } catch (err: any) {
    console.error("\n转移依然失败。错误详情:");
    if (err.logs) {
      console.error(err.logs);
    } else {
      console.error(err);
    }
  }
};

runTest().catch(console.error);
