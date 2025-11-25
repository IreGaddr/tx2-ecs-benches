import { World, defineComponent, Component, defineSystem, createSystemId } from 'tx2-ecs';
import { performance } from 'perf_hooks';

// --- Setup ---

class PositionComponent extends Component {
    // Simple data container, no reactivity needed for basic bench unless specified
    x: number = 0;
    y: number = 0;

    clone(): this {
        const c = new PositionComponent();
        c.x = this.x;
        c.y = this.y;
        return c as this;
    }
}

const Position = defineComponent('Position', () => PositionComponent);

const NoOpSystem = defineSystem(
    {
        id: createSystemId('NoOpSystem'),
        name: 'NoOpSystem',
        phases: ['update'],
    },
    (ctx) => {
        const query = ctx.world.query({ all: [Position.id] });
        let count = 0;
        for (const entityId of query.execute()) {
            count++;
            // Access component to ensure it's loaded
            const pos = ctx.world.getComponent<PositionComponent>(entityId, Position.id);
            if (pos) {
                pos.x += 1;
            }
        }
        // console.log(`Processed ${count} entities. Position.id: ${Position.id}`);
    }
);

// --- Benchmarks ---

async function runBenchmarks() {
    console.log('--- Standard Benchmarks ---');
    const world = new World();
    await world.init();
    world.addSystem(NoOpSystem);

    const ENTITY_COUNT = 100_000;

    // 1. Entity Creation
    const startCreate = performance.now();
    for (let i = 0; i < ENTITY_COUNT; i++) {
        const e = world.createEntity();
        world.addComponent(e.id, Position.create());
    }
    const endCreate = performance.now();
    console.log(`Creation (${ENTITY_COUNT} entities): ${(endCreate - startCreate).toFixed(2)} ms`);
    console.log(`  -> ${(ENTITY_COUNT / ((endCreate - startCreate) / 1000)).toFixed(0)} entities/sec`);


    // 2. System Iteration
    // Run a few frames to warm up
    for (let i = 0; i < 5; i++) await world.update(16);

    const startUpdate = performance.now();
    const FRAMES = 100;
    for (let i = 0; i < FRAMES; i++) {
        await world.update(16);
    }
    const endUpdate = performance.now();
    const avgFrameTime = (endUpdate - startUpdate) / FRAMES;
    console.log(`Iteration (${ENTITY_COUNT} entities, ${FRAMES} frames): Total ${(endUpdate - startUpdate).toFixed(2)} ms`);
    console.log(`  -> Avg Frame Time: ${avgFrameTime.toFixed(4)} ms`);
    console.log(`  -> ${(ENTITY_COUNT * FRAMES / ((endUpdate - startUpdate) / 1000)).toFixed(0)} entity-updates/sec`);


    // 3. Entity Deletion
    // Note: tx2-ecs might not have a "destroy all" fast path, so we iterate
    // We'll just destroy the world or iterate queries if needed, but let's try destroying one by one
    // Assuming we kept IDs or can query them.
    const query = world.query({ all: [Position.id] });
    const entities = Array.from(query.execute()); // Snapshot IDs

    const startDelete = performance.now();
    for (const id of entities) {
        world.destroyEntity(id);
    }
    const endDelete = performance.now();
    console.log(`Deletion (${ENTITY_COUNT} entities): ${(endDelete - startDelete).toFixed(2)} ms`);
    console.log(`  -> ${(ENTITY_COUNT / ((endDelete - startDelete) / 1000)).toFixed(0)} entities/sec`);

}

runBenchmarks().catch(console.error);
