import { fromB64, toB64, fromHEX, toHEX } from '@mysten/bcs';
import { normalizeSuiAddress, isValidSuiAddress } from '@mysten/sui/utils';

export class DataUtils {
    /**
     * Converts a standard UTF-8 string to a vector of bytes (u8).
     * Useful for Move functions that expect `vector<u8>` or `String`.
     */
    static stringToVectorU8(str: string): Uint8Array {
        return new TextEncoder().encode(str);
    }

    /**
     * Converts a vector of bytes (u8) back to a UTF-8 string.
     */
    static vectorU8ToString(bytes: Uint8Array | number[]): string {
        const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        return new TextDecoder().decode(u8);
    }

    /**
     * Normalizes a SUI address (adds 0x prefix, pads to correct length).
     */
    static normalizeAddress(address: string): string {
        return normalizeSuiAddress(address);
    }

    /**
     * Checks if a string is a valid SUI address.
     */
    static isValidAddress(address: string): boolean {
        return isValidSuiAddress(address);
    }

    /**
     * Converts bytes to Hex string.
     */
    static toHex(bytes: Uint8Array): string {
        return toHEX(bytes);
    }

    /**
     * Converts Hex string to bytes.
     */
    static fromHex(hex: string): Uint8Array {
        return fromHEX(hex);
    }

    /**
     * Converts bytes to Base64 (std logic).
     */
    static toBase64(bytes: Uint8Array): string {
        return toB64(bytes);
    }

    /**
     * Converts Base64 to bytes.
     */
    static fromBase64(b64: string): Uint8Array {
        return fromB64(b64);
    }

    /**
     * Formats an address for display (e.g. 0x1234...5678).
     * @param addr The address to format
     * @param startChars Number of characters to keep at start (default 6)
     * @param endChars Number of characters to keep at end (default 4)
     */
    static formatAddress(addr: string, startChars = 6, endChars = 4): string {
        if (!addr || addr.length <= startChars + endChars) return addr;
        return `${addr.slice(0, startChars)}...${addr.slice(-endChars)}`;
    }

    /**
     * Checks if a string looks like a valid Struct Tag (pkg::mod::type).
     */
    static isValidStructTag(tag: string): boolean {
        // Basic regex for 0x...::module::Type
        return /^0x[a-fA-F0-9]+::\w+::\w+/.test(tag);
    }
}
