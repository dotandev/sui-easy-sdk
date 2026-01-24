import { SuiClient } from '@mysten/sui/client';

export class ObjectDisplayUtils {
    constructor(private client: SuiClient) { }

    /**
     * Fetches the display metadata for a list of objects.
     * 
     * @param objectIds List of object IDs
     * @returns Map of ID -> Display Fields
     */
    async getDisplays(objectIds: string[]) {
        if (objectIds.length === 0) return {};

        // SUI RPC usually returns display in `getMultiGetObjects`
        const responses = await this.client.multiGetObjects({
            ids: objectIds,
            options: {
                showDisplay: true,
                showType: true,
                showContent: true // sometimes fallback needed
            }
        });

        const results: Record<string, any> = {};

        for (const resp of responses) {
            if (resp.data && resp.data.objectId) {
                const display = resp.data.display?.data;
                const id = resp.data.objectId;

                if (display) {
                    results[id] = display;
                } else {
                    // Fallback heuristics could go here if using old standards (Url field)
                    // But for this SDK we focus on the Display standard.
                    results[id] = null;
                }
            }
        }
        return results;
    }

    /**
     * Resolves an image URL from a display object.
     * Handles IPFS, etc.
     */
    static resolveImageUrl(display: any): string | null {
        if (!display) return null;
        const url = display.image_url || display.img_url || display.url;
        if (!url) return null;

        if (url.startsWith('ipfs://')) {
            return url.replace('ipfs://', 'https://ipfs.io/ipfs/');
        }
        return url;
    }
}
