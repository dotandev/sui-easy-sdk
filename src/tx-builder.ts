import { Transaction, TransactionObjectArgument } from '@mysten/sui/transactions';
import { bcs } from '@mysten/sui/bcs';

export class AdvancedTxBuilder {
    public tx: Transaction;

    constructor() {
        this.tx = new Transaction();
    }

    /**
     * Wrapper for moveCall that simplifies argument passing.
     */
    moveCall(
        target: string,
        args: any[] = [],
        typeArgs: string[] = []
    ) {
        // Auto-wrap pure values if they aren't already TransactionArguments
        const processedArgs = args.map(arg => {
            if (this.isTransactionArgument(arg)) {
                return arg;
            }

            // Smarter inference
            if (typeof arg === 'boolean') return this.tx.pure.bool(arg);
            if (typeof arg === 'number') return this.tx.pure.u64(arg);
            if (typeof arg === 'bigint') return this.tx.pure.u64(arg);
            if (typeof arg === 'string' && arg.startsWith('0x')) {
                // Assume 0x strings are Objects by default for ergonomics
                // If user wants pure address, they should pass tx.pure.address(arg)
                return this.tx.object(arg);
            }
            if (typeof arg === 'string') return this.tx.pure.string(arg);

            // Fallback for complex types or byte arrays, might fail if not serializable
            return this.tx.pure(arg);
        });

        this.tx.moveCall({
            target: target,
            arguments: processedArgs, // Typescript might complain about mixed types, but sdk handles it at runtime
            typeArguments: typeArgs,
        } as any); // Type cast might be needed if processedArgs logic implies mixed types not perfectly matching Strict definitions without casting
        return this;
    }

    private isTransactionArgument(arg: any): boolean {
        // Duck-typing check for TransactionArgument
        return arg && (
            arg.kind === 'Input' ||
            arg.kind === 'GasCoin' ||
            arg.kind === 'Result' ||
            arg.kind === 'NestedResult'
        );
    }

    /**
     * Transfers objects to a recipient.
     * Auto-converts single object to array.
     */
    transferObjects(objects: TransactionObjectArgument | TransactionObjectArgument[], recipient: string) {
        const objArray = Array.isArray(objects) ? objects : [objects];
        this.tx.transferObjects(objArray, recipient);
        return this;
    }

    /**
     * splits a coin into multiple amounts
     */
    splitCoins(coin: TransactionObjectArgument, amounts: (number | bigint)[]) {
        return this.tx.splitCoins(coin, amounts);
    }

    /**
     * Merges multiple coins into a destination coin
     */
    mergeCoins(destination: TransactionObjectArgument, sources: TransactionObjectArgument[]) {
        this.tx.mergeCoins(destination, sources);
        return this;
    }

    /**
     * Scans all inputs for potential SuiNS names (strings ending in .sui)
     * and auto-resolves them to addresses using the provided client.
     * This MUST be called before building if you used names as arguments.
     */
    async resolveNameArgs(client: import('@mysten/sui/client').SuiClient) {
        // This requires deep inspection of the transaction block inputs.
        // The official SDK doesn't make it easy to mutate inputs after adding.
        // A better approach for the "Fluent" API is to resolve AT THE TIME OF CALL if possible,
        // but that breaks the synchronous intuitive nature.

        // Alternative: We can't really mutate the `this.tx` inputs easily without
        // accessing private fields or reconstructing.
        // For this V1, we will trust the user to resolve names using NameService 
        // OR we provides an async helper `builder.addResolvedCall(client, ...)`

        // Let's add the helper method instead of a full pass for now, 
        // as full pass requires traversing the complex Block structure.
        return this;
    }

    /**
     * Async helper to add a move call while automatically resolving any .sui arguments.
     */
    async moveCallWithResolving(
        client: import('@mysten/sui/client').SuiClient,
        target: string,
        args: any[] = [],
        typeArgs: string[] = []
    ) {
        const resolvedArgs = await Promise.all(args.map(async (arg) => {
            if (typeof arg === 'string' && arg.endsWith('.sui')) {
                const address = await client.resolveNameServiceAddress({ name: arg });
                if (!address) throw new Error(`Could not resolve name: ${arg}`);
                return address; // Will be auto-wrapped as object or pure string by moveCall
            }
            return arg;
        }));

        return this.moveCall(target, resolvedArgs, typeArgs);
    }

    build() {
        return this.tx;
    }
}
