import { SuiEasyClient } from '../src/client';
import { AdvancedTxBuilder } from '../src/tx-builder';
import { CoinUtils } from '../src/coin-utils';
import { KioskUtils } from '../src/kiosk';
import { ObjectDisplayUtils } from '../src/display';

async function main() {
  const client = new SuiEasyClient({ url: 'https://fullnode.mainnet.sui.io' });
  const myAddress = 'demo.sui'; // Universal Naming!

  // 1. Universal Naming - Fetch by name
  console.log('Fetching objects for', myAddress);
  try {
    const objects = await client.getAllOwnedObjects(myAddress);
    console.log(`Found ${objects.length} objects`);










    // 2. Fetch Display Metadata
    const displayUtils = new ObjectDisplayUtils(client);
    const displays = await displayUtils.getDisplays(objects.slice(0, 5).map(o => o.data?.objectId).filter(Boolean) as string[]);
    console.log('Displays fetched:', Object.keys(displays).length);
  } catch (e) {
    console.log('Could not resolve or fetch objects (expected in demo env)');
  }









  // 3. Intelligent Coin Selection with Name
  console.log('Selecting coins via name...');
  try {
    const { selectedCoins } = await CoinUtils.selectCoins(
      client,
      'demo.sui', // Name resolution works here too!
      1000n
    );
    console.log(`Selected ${selectedCoins.length} coins`);
  } catch (e) { /* expected */ }








  // 4. Building Transaction with Kiosk and Names
  console.log('Building transaction...');
  const builder = new AdvancedTxBuilder();

  // Create Kiosk
  const { kiosk, kioskOwnerCap } = KioskUtils.createKiosk(builder.tx);

  // Use resolved name in move call
  try {
    await builder.moveCallWithResolving(
      client,
      '0x2::sui::transfer',
      ['friend.sui'] // Will be resolved to address
    );
  } catch (e) {
    console.log('Name resolution for "friend.sui" failed as expected (demo only).');
  }

  const tx = builder.build();
  console.log('Transaction built.');
}






main().catch(console.error);
