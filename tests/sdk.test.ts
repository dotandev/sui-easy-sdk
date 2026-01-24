import { describe, it, expect, vi } from 'vitest';
import { AdvancedTxBuilder } from '../src/tx-builder';
import { NameService } from '../src/names';
import { CoinUtils } from '../src/coin-utils';
import { ObjectDisplayUtils } from '../src/display';
import { KioskUtils } from '../src/kiosk';
import { SuiEasyClient } from '../src/client';
import { DataUtils } from '../src/utils';

describe('AdvancedTxBuilder', () => {
    it('should build a simple moveCall transaction', () => {
        const builder = new AdvancedTxBuilder();
        builder.moveCall('0x2::sui::transfer', ['0x2'], ['0x2::sui::SUI']);

        const tx = builder.build();
        expect(tx.getData().commands).toHaveLength(1);
        expect(tx.getData().commands[0].$kind).toBe('MoveCall');
    });

    it('should handle transferObjects', () => {
        const builder = new AdvancedTxBuilder();
        const objectArg = builder.tx.object('0x123');
        builder.transferObjects(objectArg, '0xe88a101f8021425121b6d0912f2a71dc1c8340d2167098418728b75960098f99');

        const tx = builder.build();
        expect(tx.getData().commands).toHaveLength(1);
        expect(tx.getData().commands[0].$kind).toBe('TransferObjects');
    });

    it('should resolve .sui names in moveCallWithResolving', async () => {
        const builder = new AdvancedTxBuilder();

        const mockClient = {
            resolveNameServiceAddress: vi.fn().mockResolvedValue('0xe88a101f8021425121b6d0912f2a71dc1c8340d2167098418728b75960098f99')
        } as any;

        await builder.moveCallWithResolving(
            mockClient,
            '0x2::sui::transfer',
            ['demo.sui']
        );

        const tx = builder.build();
        const cmd = tx.getData().commands[0] as any;
        expect(cmd.MoveCall.arguments[0].$kind).toBe('Input');
    });
});

describe('SuiEasyClient', () => {
    it('should auto-resolve names', async () => {
        // Mock inheritance - tricky with vi.fn but we simulate the method behavior
        const client = new SuiEasyClient({ url: 'https://fullnode.testnet.sui.io' });
        client.resolveNameServiceAddress = vi.fn().mockResolvedValue('0xRESOLVED');

        const addr = await client.resolveAddress('demo.sui');
        expect(addr).toBe('0xRESOLVED');

        const plain = await client.resolveAddress('0x123');
        expect(plain).toBe('0x123');
    });
});

describe('CoinUtils', () => {
    it('should select coins using biggest-first strategy', async () => {
        const mockCoins = [
            { coinObjectId: 'id1', balance: '100' },
            { coinObjectId: 'id2', balance: '500' },
            { coinObjectId: 'id3', balance: '50' }
        ];

        const mockClient = {
            getCoins: vi.fn().mockResolvedValue({
                data: mockCoins,
                hasNextPage: false
            })
        } as any;

        const result = await CoinUtils.selectCoins(mockClient, '0xOwner', 400n);
        expect(result.selectedCoins).toHaveLength(1);
        expect(result.selectedCoins[0].coinObjectId).toBe('id2');
    });

    it('should resolve owner name', async () => {
        const mockClient = {
            getCoins: vi.fn().mockResolvedValue({ data: [], hasNextPage: false }),
            resolveNameServiceAddress: vi.fn().mockResolvedValue('0xRESOLVED')
        } as any;

        try {
            await CoinUtils.selectCoins(mockClient, 'demo.sui', 100n);
        } catch (e) {
            // will fail on balance, but we check if resolve called
        }

        expect(mockClient.resolveNameServiceAddress).toHaveBeenCalledWith({ name: 'demo.sui' });
    });
});

describe('KioskUtils', () => {
    it('should create kiosk commands', () => {
        const builder = new AdvancedTxBuilder();
        KioskUtils.createKiosk(builder.tx);

        const tx = builder.build();
        expect(tx.getData().commands).toHaveLength(2);
    });
});

describe('DataUtils', () => {
    it('should convert string to vector u8 and back', () => {
        const str = 'hello world';
        const bytes = DataUtils.stringToVectorU8(str);
        expect(bytes).toBeInstanceOf(Uint8Array);

        const decoded = DataUtils.vectorU8ToString(bytes);
        expect(decoded).toBe(str);
    });

    it('should handle hex conversions', () => {
        const bytes = new Uint8Array([0, 255]);
        const hex = DataUtils.toHex(bytes);
        expect(hex).toBe('00ff');

        const back = DataUtils.fromHex(hex);
        expect(back).toEqual(bytes);
    });

    it('should format address', () => {
        const addr = '0x1234567890abcdef1234567890abcdef12345678';
        const formatted = DataUtils.formatAddress(addr); // default 6...4
        expect(formatted).toBe('0x1234...5678');
    });

    it('should validate struct tags', () => {
        expect(DataUtils.isValidStructTag('0x2::sui::SUI')).toBe(true);
        expect(DataUtils.isValidStructTag('invalid')).toBe(false);
    });
});
