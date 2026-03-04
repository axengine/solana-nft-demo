
import {
    Connection,
    Keypair,
    SystemProgram,
    Transaction,
    sendAndConfirmTransaction,
    PublicKey,
} from '@solana/web3.js';
import {
    TOKEN_2022_PROGRAM_ID,
    ExtensionType,
    createInitializeMintInstruction,
    getMintLen,
    createInitializeMetadataPointerInstruction,
    getAssociatedTokenAddressSync,
    createAssociatedTokenAccountInstruction,
    createMintToInstruction,
    createTransferInstruction,
} from '@solana/spl-token';
import {
    createInitializeInstruction,
    pack,
    TokenMetadata
} from '@solana/spl-token-metadata';
import fs from 'fs';

// 加载本地钱包
const walletFile = '/Users/axe/.config/solana/id.json';
const secretKey = JSON.parse(fs.readFileSync(walletFile, 'utf-8'));
const payer = Keypair.fromSecretKey(new Uint8Array(secretKey));

const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

/**
 * 创建一个带有原生 Metadata 的 Token-2022 NFT
 */
export const createToken2022Nft = async (name: string, symbol: string, uri: string) => {
    console.log(`正在创建 Token-2022 NFT: ${name}`);

    const mint = Keypair.generate();
    const decimals = 0; // NFT 的精度为 0

    // 定义元数据结构
    const metaData: TokenMetadata = {
        updateAuthority: payer.publicKey,
        mint: mint.publicKey,
        name: name,
        symbol: symbol,
        uri: uri,
        additionalMetadata: [['Creator', 'Axe']],
    };

    // 1. 计算账户长度
    // 需要 Mint 基础长度 + 元数据指针扩展长度 + 元数据内容长度
    const mintLen = getMintLen([ExtensionType.MetadataPointer]);
    const metadataLen = pack(metaData).length;

    const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);

    // 2. 构造交易：创建账户、初始化元数据指针、初始化 Mint、写入元数据内容
    const transaction = new Transaction().add(
        SystemProgram.createAccount({
            fromPubkey: payer.publicKey,
            newAccountPubkey: mint.publicKey,
            space: mintLen,
            lamports,
            programId: TOKEN_2022_PROGRAM_ID,
        }),
        // 初始化元数据指针，指向自己
        createInitializeMetadataPointerInstruction(
            mint.publicKey,
            payer.publicKey,
            mint.publicKey,
            TOKEN_2022_PROGRAM_ID
        ),
        // 初始化 Mint
        createInitializeMintInstruction(
            mint.publicKey,
            decimals,
            payer.publicKey,
            null,
            TOKEN_2022_PROGRAM_ID
        ),
        // 初始化元数据内容 (这会增加账户空间并写入数据)
        createInitializeInstruction({
            programId: TOKEN_2022_PROGRAM_ID,
            metadata: mint.publicKey,
            updateAuthority: payer.publicKey,
            mint: mint.publicKey,
            mintAuthority: payer.publicKey,
            name: metaData.name,
            symbol: metaData.symbol,
            uri: metaData.uri,
        })
    );

    await sendAndConfirmTransaction(connection, transaction, [payer, mint]);
    console.log(`NFT Mint 成功: ${mint.publicKey.toBase58()}`);

    // 3. 铸造 1 个给 payer
    const ata = getAssociatedTokenAddressSync(mint.publicKey, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);

    const mintTx = new Transaction().add(
        createAssociatedTokenAccountInstruction(
            payer.publicKey,
            ata,
            payer.publicKey,
            mint.publicKey,
            TOKEN_2022_PROGRAM_ID
        ),
        createMintToInstruction(
            mint.publicKey,
            ata,
            payer.publicKey,
            1,
            [],
            TOKEN_2022_PROGRAM_ID
        )
    );

    await sendAndConfirmTransaction(connection, mintTx, [payer]);
    console.log(`已将 1 个 Token 铸造到 ATA: ${ata.toBase58()}`);

    return mint.publicKey;
};

/**
 * 转移 Token-2022 NFT
 */
export const transferToken2022Nft = async (mint: PublicKey, toOwner: PublicKey) => {
    console.log(`正在转移 Token-2022 NFT ${mint.toBase58()} 到 ${toOwner.toBase58()}...`);

    const sourceAta = getAssociatedTokenAddressSync(mint, payer.publicKey, false, TOKEN_2022_PROGRAM_ID);
    const destAta = getAssociatedTokenAddressSync(mint, toOwner, false, TOKEN_2022_PROGRAM_ID);

    const transaction = new Transaction().add(
        createAssociatedTokenAccountInstruction(
            payer.publicKey,
            destAta,
            toOwner,
            mint,
            TOKEN_2022_PROGRAM_ID
        ),
        createTransferInstruction(
            sourceAta,
            destAta,
            payer.publicKey,
            1,
            [],
            TOKEN_2022_PROGRAM_ID
        )
    );

    await sendAndConfirmTransaction(connection, transaction, [payer]);
    console.log("转移成功！");
};

// 执行测试
const run = async () => {
    const mintAddress = await createToken2022Nft("T22 NFT", "T22", "https://example.com/t22.json");

    // 转移测试
    const receiver = Keypair.generate().publicKey;
    await transferToken2022Nft(mintAddress, receiver);
};

run().catch(console.error);

/*
正在创建 Token-2022 NFT: T22 NFT
NFT Mint 成功: 36LNMTtEdXVgyCVfg64oMpFGgW9KTZ1tYQTrDFdyCgmf
已将 1 个 Token 铸造到 ATA: 6kGd5JxaaysfscawZmbe149kEADb8TuSLUCRP3R7NsRK
正在转移 Token-2022 NFT 36LNMTtEdXVgyCVfg64oMpFGgW9KTZ1tYQTrDFdyCgmf 到 6pALL71cU86DXxzhvr3Byv7L2VZVJjrk8fc4VFfrxrqc...
转移成功！
*/