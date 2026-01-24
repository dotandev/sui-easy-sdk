import { Transaction, TransactionObjectArgument } from '@mysten/sui/transactions';
import { SuiClient } from '@mysten/sui/client';

// Note: @mysten/kiosk is a separate package. 
// For this SDK we will wrap the transaction building logic manually 
// OR assume the user has installed @mysten/kiosk.
// Given strict instructions not to install new things unless needed, 
// I will implement a lightweight wrapper using plain PTBs for common tasks.
// BUT calling 0x2::kiosk functions directly is safer and we don't depend on extra libs.

export class KioskUtils {
    // 0x2::kiosk module ID
    static KIOSK_MODULE = '0x2::kiosk';
    static KIOSK_TYPE = '0x2::kiosk::Kiosk';

    /**
     * Creates a new Kiosk and shares it.
     * Returns the [kiosk, kioskOwnerCap] transaction arguments.
     */
    static createKiosk(tx: Transaction) {
        const [kiosk, cap] = tx.moveCall({
            target: `${KioskUtils.KIOSK_MODULE}::new`,
        });

        tx.moveCall({
            target: '0x2::transfer::public_share_object',
            typeArguments: [KioskUtils.KIOSK_TYPE],
            arguments: [kiosk],
        });

        // Cap usually transferred to sender, but we return it for flexibility
        return { kiosk, kioskOwnerCap: cap };
    }

    /**
     * Places an item into the Kiosk.
     */
    static place(
        tx: Transaction,
        kiosk: TransactionObjectArgument,
        kioskCap: TransactionObjectArgument,
        item: TransactionObjectArgument,
        itemType: string
    ) {
        tx.moveCall({
            target: `${KioskUtils.KIOSK_MODULE}::place`,
            typeArguments: [itemType],
            arguments: [kiosk, kioskCap, item]
        });
    }

    /**
     * Withdraws an item from the Kiosk.
     */
    static withdraw(
        tx: Transaction,
        kiosk: TransactionObjectArgument,
        kioskCap: TransactionObjectArgument,
        itemId: string | TransactionObjectArgument,
        itemType: string
    ) {
        // If itemId is string, wrap resolve mechanism or assume pure ID for MoveCall?
        // Kiosk::take takes ID.
        // It generally takes the Object ID as ID.

        // Handling ID wrapper for `take`.
        const idArg = typeof itemId === 'string' ? tx.pure.id(itemId) : itemId;

        return tx.moveCall({
            target: `${KioskUtils.KIOSK_MODULE}::take`,
            typeArguments: [itemType],
            arguments: [kiosk, kioskCap, idArg]
        });
    }
}
