import { World, defineComponent, Component, defineSystem, createSystemId } from 'tx2-ecs';
import { createSyncManager } from 'tx2-ecs/shared';
import { performance } from 'perf_hooks';

// --- Setup ---

class DataComponent extends Component {
    // Reactive properties are needed for delta tracking usually
    // But let's assume the sync manager handles it via component replacement or internal signals
    // If the framework requires signals for fine-grained updates, we should use them.
    private valueSignal = this.defineReactive('value', 0);
    private payloadSignal = this.defineReactive('payload', "");

    get value() { return this.valueSignal.get(); }
    set value(v: number) { this.valueSignal.set(v); }

    get payload() { return this.payloadSignal.get(); }
    set payload(v: string) { this.payloadSignal.set(v); }

    clone(): this {
        const c = new DataComponent();
        c.value = this.value;
        c.payload = this.payload;
        return c as this;
    }
}

const Data = defineComponent('Data', () => DataComponent);

async function runBenchmarks() {
    console.log('--- Delta Compression Benchmarks ---');
    const world = new World();
    await world.init();

    const ENTITY_COUNT = 10_000;
    console.log(`Creating ${ENTITY_COUNT} entities...`);

    for (let i = 0; i < ENTITY_COUNT; i++) {
        const e = world.createEntity();
        const data = Data.create();
        data.value = i;
        data.payload = "x".repeat(100); // 100 bytes payload
        world.addComponent(e.id, data);
    }

    // Setup Sync Manager
    // We need to capture the output
    let lastMessage: any = null;
    const syncManager = createSyncManager(world, {
        mode: 'manual', // Use manual mode for control
        syncInterval: 100, // ms
    });

    syncManager.onMessage((msg) => {
        lastMessage = msg;
    });

    // 1. Full Snapshot (Initial Sync)
    // Force a sync
    console.log('Generating Full Snapshot...');
    const startFull = performance.now();

    syncManager.sendSnapshot();
    // Also prime the delta compressor so the next delta is relative to this state
    // We discard this first 'delta' which is actually a full state dump in delta format
    syncManager.sendDelta();

    // Wait for message (should be sync if synchronous, but let's wait a tick)
    await new Promise(r => setTimeout(r, 0));

    const endFull = performance.now();

    if (!lastMessage) {
        console.error("Failed to generate snapshot");
        return;
    }

    const fullSize = JSON.stringify(lastMessage).length;
    console.log(`Full Snapshot Size: ${(fullSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`Time to generate: ${(endFull - startFull).toFixed(2)} ms`);

    // 2. Delta Update
    // Modify 10% of entities
    console.log('Modifying 10% of entities...');
    const query = world.query({ all: [Data.id] });
    let count = 0;
    for (const entityId of query.execute()) {
        if (count++ % 10 === 0) {
            const data = world.getComponent<DataComponent>(entityId, Data.id);
            if (data) {
                data.value += 1; // Small change
            }
        }
    }

    lastMessage = null;
    const startDelta = performance.now();

    // Trigger updates
    await world.update(16);
    syncManager.sendDelta();

    // Wait for message
    await new Promise(r => setTimeout(r, 0));

    const endDelta = performance.now();

    if (!lastMessage) {
        console.error("Failed to generate delta");
        return;
    }

    console.log(`Delta Message Type: ${lastMessage.type}`);
    const deltaSize = JSON.stringify(lastMessage).length;
    console.log(`Delta Snapshot Size: ${(deltaSize / 1024).toFixed(2)} KB`);
    console.log(`Compression Ratio: ${(fullSize / deltaSize).toFixed(1)}x`);

    // Cleanup
    // syncManager.stop(); // if exists
}

runBenchmarks().catch(console.error);
