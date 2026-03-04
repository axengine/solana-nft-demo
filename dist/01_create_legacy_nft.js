import { createNft, TokenStandard, } from '@metaplex-foundation/mpl-token-metadata';
import { generateSigner, percentAmount, } from '@metaplex-foundation/umi';
import { getUmi } from './utils.js';
async function main() {
    const umi = await getUmi();
    // 1. 生成 NFT 的 Mint 账户 (相当于 ERC721 的唯一 Token ID)
    const mint = generateSigner(umi);
    console.log("正在创建 Legacy NFT...");
    console.log(`Mint 地址: ${mint.publicKey}`);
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
        console.log("NFT 发行成功!");
        console.log("result:", result);
        // 3. 模拟转账 (钱包转账功能测试)
        const recipient = generateSigner(umi).publicKey; // 随机生成一个接收地址
        console.log(`正在模拟转账至: ${recipient}`);
        // 在 Solana 中，转账 NFT 本质上是转账 Token Account 中的 1 个单位
        // Umi 封装了复杂的 Token Account 创建逻辑
        // 后续我们将演示如何使用底层 Transfer 指令，
        // 这里先确认发行成功。
    }
    catch (error) {
        console.error("发行失败 (请确认本地节点已启动: solana-test-validator):", error);
    }
}
main();
