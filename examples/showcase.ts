import { SuiEasyClient } from '../src/client';
import { AdvancedTxBuilder } from '../src/tx-builder';
import { CoinUtils } from '../src/coin-utils';
import { KioskUtils } from '../src/kiosk';
import { ObjectDisplayUtils } from '../src/display';
import { DataUtils } from '../src/utils';

/**
 * SHOWCASE: Building a Complex SUI Application Flow
 * 
 * Scenario:
 * 1. User 'demo.sui' wants to buy an NFT.
 * 2. They need to select enough coins.
 * 3. They will interact with a Kiosk to place an item.
 * 4. We resolve all names and addresses automatically.
 */
async function main() {
    // 1. Setup Universal Client
    const client = new SuiEasyClient({ url: 'https://fullnode.mainnet.sui.io' });
    const user = 'demo.sui'; // Universal Naming

    console.log(`--- Starting Flow for user: ${user} ---`);







    // 2. Fetch Portfolio & Display
    try {
        console.log('Fetching portfolio...');
        const objects = await client.getAllOwnedObjects(user);

        // Filter for potential NFTs (just as an example)
        const potentialNFTs = objects.filter(o => o.data?.type?.includes('::nft::'));
        const ids = potentialNFTs.map(o => o.data?.objectId).filter(Boolean) as string[];

        if (ids.length > 0) {
            const displayUtils = new ObjectDisplayUtils(client);
            const displays = await displayUtils.getDisplays(ids);

            console.log(`Found ${ids.length} NFTs. Display Data:`);
            Object.entries(displays).forEach(([id, meta]) => {
                const img = ObjectDisplayUtils.resolveImageUrl(meta);
                console.log(`- ${id}: ${meta?.name || 'Unknown'} (${img})`);
            });
        }
    } catch (e) {
        console.warn('Could not fetch/display portfolio (User might not exist on mainnet)');
    }








    // 3. Prepare Transaction
    const builder = new AdvancedTxBuilder();
    const PAYMENT_AMOUNT = 1_000_000_000n; // 1 SUI




    // 4. Smart Coin Selection
    try {
        console.log('Selecting coins...');
        const { selectedCoins } = await CoinUtils.selectCoins(
            client,
            user,
            PAYMENT_AMOUNT,
            '0x2::sui::SUI',
            'biggest-first'
        );
        console.log(`Selected ${selectedCoins.length} coins for payment.`);

        // Add coin merge/split logic to tx
        const [paymentCoin] = CoinUtils.createCoinInput(
            builder.tx,
            selectedCoins,
            PAYMENT_AMOUNT,
            '0x2::sui::SUI'
        );







        // 5. Interact with Kiosk (e.g., buying or placing)
        // Let's simulate creating a Kiosk and placing the payment (as if it were an item, for demo syntax)
        const { kiosk, kioskOwnerCap } = KioskUtils.createKiosk(builder.tx);

        // Example: Using DataUtils to create a message
        const message = DataUtils.stringToVectorU8('Hello Kiosk');

        // Move Call with Auto-Resolution
        // We call a hypothetical function that takes the coin and the message
        await builder.moveCallWithResolving(
            client,
            '0xExamplePackage::market::buy_item',
            [
                kiosk,
                paymentCoin,
                'seller.sui', // Resolved to seller's address!
                message // Auto-converted? No, we used DataUtils manually, but builder handles valid inputs
            ]
        );

    } catch (e) {
        console.log('Transaction setup skipped (no coins/user).');
    }





    // 6. Final Build
    const tx = builder.build();
    console.log(`Transaction built successfully with ${tx.getData().commands.length} commands.`);
    console.log('Ready to sign and execute!');
}

main().catch(console.error);
