import { SuiClient } from '@mysten/sui/client';

export class NameService {
    constructor(private client: SuiClient) { }

    /**
     * Resolves a SuiNS name to an address (e.g., "demo.sui" -> "0x...").
     */
    async resolveName(name: string): Promise<string | null> {
        try {
            const address = await this.client.resolveNameServiceAddress({
                name,
            });
            return address;
        } catch (e) {
            // Return null if not found or error
            return null;
        }
    }

    /**
     * Resolves an address to a generic name (Reverse Lookup).
     */
    async resolveAddress(address: string): Promise<string | null> {
        try {
            const names = await this.client.resolveNameServiceNames({
                address,
                limit: 1,
            });
            if (names.data.length > 0) {
                return names.data[0];
            }
            return null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Fetches detailed Name Object data.
     */
    async getNameObject(name: string) {
        // This often requires knowing the registry or specific object ID logic,
        // but the RPC provides a helper now.
        // For deeper metadata, we might need to fetch the NFT object itself if we have the ID.
        // The standard client doesn't expose "getNameObject" directly easily without knowing the ID.
        // We will stick to resolution for now.
        return this.resolveName(name);
    }
}
