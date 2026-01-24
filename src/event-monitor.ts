import { SuiClient, SuiEvent } from '@mysten/sui/client';

export class EventMonitor {
    private isPolling = false;
    private intervalId: NodeJS.Timeout | null = null;
    private processedCursors = new Set<string>(); // Simple dedup mechanism

    constructor(
        private client: SuiClient,
        public pollIntervalMs = 2000
    ) { }

    /**
     * Subscribes to events via polling (more reliable than WebSocket for simple historical fetch).
     * Note: The official simplified SDK often relies on RPC method "suix_queryEvents".
     * This is a "Robust" monitor that polls if WSS is flaky or unavailable.
     */
    async startPolling(
        filter: any,
        onEvent: (event: SuiEvent) => void,
        startTime: number = Date.now()
    ) {
        if (this.isPolling) return;
        this.isPolling = true;

        // Start slightly in the past or now
        // In a real implementation, we would track the last "txDigest" and "eventSeq".
        let cursor: any = undefined; // Start from latest if undefined usually, but queryEvents behavior varies.

        // Actually, for queryEvents, filtering by time range is not direct, 
        // we filter by MoveModule/Sender etc. and paginate backward/forward.

        // This is a simplified poller.
        this.intervalId = setInterval(async () => {
            try {
                const events = await this.client.queryEvents({
                    query: filter,
                    cursor,
                    limit: 10,
                    order: 'ascending' // We want new events
                });

                // If we have no cursor, we might get old events. 
                // A robust system needs to checkpoint the cursor.

                for (const event of events.data) {
                    // crude dedup or time check
                    if (Number(event.timestampMs) >= startTime) {
                        const eventId = `${event.id.txDigest}_${event.id.eventSeq}`;
                        if (!this.processedCursors.has(eventId)) {
                            this.processedCursors.add(eventId);
                            onEvent(event);
                        }
                    }
                }

                if (events.nextCursor) {
                    cursor = events.nextCursor;
                }
            } catch (e) {
                console.error('Error polling events:', e);
            }
        }, this.pollIntervalMs);
    }

    stop() {
        this.isPolling = false;
        if (this.intervalId) clearInterval(this.intervalId);
    }
}
