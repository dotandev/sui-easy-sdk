import { SuiClient } from '@mysten/sui/client';

export class DataWalker {
    constructor(private client: SuiClient) { }

    /**
     * Recursively fetches all dynamic fields of an object.
     * WARNING: This can be expensive for large tables. Use with caution/limits.
     */
    async getAllDynamicFields(parentId: string) {
        let hasNextPage = true;
        let nextCursor: string | null | undefined = null;
        const allFields = [];

        while (hasNextPage) {
            const response = await this.client.getDynamicFields({
                parentId,
                cursor: nextCursor,
            });

            allFields.push(...response.data);
            hasNextPage = response.hasNextPage;
            nextCursor = response.nextCursor;
        }

        return allFields;
    }

    /**
     * Walks a Table/Bag, calling a visitor function for each item.
     * Efficiently paginates through keys.
     */
    async walkTable(
        tableId: string,
        visitor: (field: any) => Promise<void> | void
    ) {
        let hasNextPage = true;
        let nextCursor: string | null | undefined = null;

        while (hasNextPage) {
            const response = await this.client.getDynamicFields({
                parentId: tableId,
                cursor: nextCursor,
            });

            for (const item of response.data) {
                await visitor(item);
            }

            hasNextPage = response.hasNextPage;
            nextCursor = response.nextCursor;
        }
    }

    /**
     * Fetches the value of a specific Dynamic Field or Table entry.
     */
    async getPayload(parentId: string, name: any) {
        // "name" needs to be properly typed/structured (type, value)
        return this.client.getDynamicFieldObject({
            parentId,
            name,
        });
    }
}
