import { SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';

export type CoinSelectionStrategy = 'all' | 'biggest-first' | 'exact-match';

export class CoinUtils {

    /**
     * Selects coins to cover a specific amount with pagination and strategies.
     * 
     * @param client SUI Client
     * @param owner Address of the coin owner
     * @param amount Amount required (in MIST)
     * @param coinType Coin type (default SUI)
     * @param strategy 'biggest-first' is usually best to minimize object count.
     */
    static async selectCoins(
        client: SuiClient,
        ownerOrName: string,
        amount: bigint,
        coinType = '0x2::sui::SUI',
        strategy: CoinSelectionStrategy = 'biggest-first'
    ) {
        // Resolve owner if client has resolution capability (Basic Duck typing or check method)
        let owner = ownerOrName;
        if (ownerOrName.endsWith('.sui') && 'resolveNameServiceAddress' in client) {
            // @ts-ignore
            const resolved = await client.resolveNameServiceAddress({ name: ownerOrName });
            if (!resolved) throw new Error(`Could not resolve name: ${ownerOrName}`);
            owner = resolved;
        }

        let hasNextPage = true;
        let nextCursor: string | null | undefined = null;
        const allCoins: any[] = [];

        // 1. Fetch ALL coins (or until safe limit)
        // In production, might want to limit this loop if user has 10k coins
        while (hasNextPage) {
            const response = await client.getCoins({
                owner,
                coinType,
                cursor: nextCursor
            });
            allCoins.push(...response.data);
            hasNextPage = response.hasNextPage;
            nextCursor = response.nextCursor;
        }

        const sortedCoins = allCoins.sort((a, b) => {
            const balA = BigInt(a.balance);
            const balB = BigInt(b.balance);
            // Descending for biggest-first
            return balA < balB ? 1 : -1;
        });

        const selected = [];
        let total = 0n;

        for (const coin of sortedCoins) {
            if (total >= amount) break;
            selected.push(coin);
            total += BigInt(coin.balance);
        }

        if (total < amount) {
            throw new Error(`Insufficient balance. Needed ${amount}, found ${total}`);
        }

        return {
            selectedCoins: selected,
            totalAmount: total,
            coinType
        };
    }

    /**
     * Prepares inputs for a transaction.
     * If multiple coins are needed, it sets the first as the primary payment coin
     * and merges others into it (or uses them as input for PaySui/Pay).
     * 
     * Note: Programmable Transactions handle multiple inputs natively for gas payment,
     * but for transferring a specific amount of a custom coin, you often need to merge 
     * or use `splitCoins` from a specific input.
     */
    static createCoinInput(
        tx: Transaction,
        coins: any[],
        amount: bigint,
        coinType: string
    ) {
        // If it's SUI and we are using it for gas, tx.gas is usually enough if strictly for gas.
        // But if we are transferring SUI, we might need to split from gas.

        if (coinType === '0x2::sui::SUI') {
            // For SUI, we can usually just use `tx.splitCoins(tx.gas, [amount])` 
            // assuming the gas object selected by the wallet/signer covers it.
            // However, provided coins list allows explicit behavior.
            return tx.splitCoins(tx.gas, [amount]);
        }

        // For Custom Tokens:
        // We typically take the first coin, merge others into it, then split.
        const primaryCoin = tx.object(coins[0].coinObjectId);

        if (coins.length > 1) {
            tx.mergeCoins(
                primaryCoin,
                coins.slice(1).map(c => tx.object(c.coinObjectId))
            );
        }

        return tx.splitCoins(primaryCoin, [amount]);
    }
}
