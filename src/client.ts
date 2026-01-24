import { SuiClient, SuiClientOptions } from '@mysten/sui/client';

export class SuiEasyClient extends SuiClient {
    constructor(options: SuiClientOptions) {
        super(options);
    }

    /**
     * Helper to resolve an address or name to an address.
     * If input ends with .sui, it tries to resolve it.
     */
    async resolveAddress(addressOrName: string): Promise<string> {
        if (addressOrName.endsWith('.sui')) {
            const address = await this.resolveNameServiceAddress({ name: addressOrName });
            if (!address) throw new Error(`Could not resolve name: ${addressOrName}`);
            return address;
        }
        return addressOrName;
    }

    /**
     * Fetches all owned objects of a specific type, automatically handling pagination.
     * Supports SUI names (e.g. "demo.sui") as owner.
     */
    async getAllOwnedObjects(addressOrName: string, typeFilter?: string) {
        const address = await this.resolveAddress(addressOrName);

        let hasNextPage = true;
        let nextCursor: string | null | undefined = null;
        const allData = [];

        while (hasNextPage) {
            const response = await this.getOwnedObjects({
                owner: address,
                filter: typeFilter ? { StructType: typeFilter } : undefined,
                cursor: nextCursor,
                options: {
                    showContent: true,
                    showType: true,
                },
            });

            allData.push(...response.data);
            hasNextPage = response.hasNextPage;
            nextCursor = response.nextCursor;
        }

        return allData;
    }

    /**
     * Parses SUI error messages into a more human-readable format.
     * Extracts Move abort codes if present.
     */
    parseError(error: any): string {
        if (typeof error === 'string') return error;
        if (error?.message) {
            const message = error.message;
            // Try to extract Move abort code
            // Example: "MoveAbort(..., 1001)"
            const abortMatch = message.match(/MoveAbort\(.*?, (\d+)\)/);
            if (abortMatch) {
                return `Transaction failed with Move Abort Code: ${abortMatch[1]}. Check container module error constants.`;
            }
            return message;
        }
        return 'Unknown error occurred';
    }
}
