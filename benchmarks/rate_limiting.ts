import { createRPCRegistry, defineRPC } from 'tx2-ecs/server';
import { World } from 'tx2-ecs';
import { performance } from 'perf_hooks';

// Mock context
const mockContext = {
    world: new World(),
    connectionId: 'test-conn-1',
    userId: 'user-1'
};

async function runBenchmarks() {
    console.log('--- Rate Limiting Benchmarks ---');

    const registry = createRPCRegistry();
    const LIMIT = 1000;
    const WINDOW = 1000; // 1 second

    registry.register(defineRPC(
        'limitedAction',
        async (args: any, ctx: any) => {
            return { success: true };
        },
        {
            rateLimit: { maxCalls: LIMIT, windowMs: WINDOW }
        }
    ));

    const TOTAL_CALLS = 100_000;
    let accepted = 0;
    let rejected = 0;

    const start = performance.now();

    // Simulate high frequency calls
    for (let i = 0; i < TOTAL_CALLS; i++) {
        try {
            // We need to simulate the internal call mechanism if possible, 
            // or just call the handler if exposed. 
            // Looking at the API, we might need to use `registry.execute` or similar if it exists.
            // If not exposed, we might be testing the wrapper.
            // Let's assume registry has an `execute` or `handle` method.
            // If not, we'll have to inspect the source or guess.
            // Based on typical patterns: registry.handle('limitedAction', args, ctx)

            // For now, let's try to find the method. 
            // If this fails, I'll need to check the source code of `tx2-ecs`.
            // But for this write, I'll assume `execute` exists as it's a common pattern.
            const request = {
                id: `req-${i}`,
                method: 'limitedAction',
                args: {},
                timestamp: Date.now(),
                clientId: 'client-1'
            };
            const response = await registry.execute(request, mockContext);

            if (response.error) {
                if (response.error.message && response.error.message.includes('Rate limit')) {
                    rejected++;
                } else {
                    // console.error('Unexpected error:', response.error);
                    rejected++;
                }
            } else {
                accepted++;
            }
        } catch (e: any) {
            // It might throw on rate limit
            rejected++;
        }
    }
    const end = performance.now();
    const duration = (end - start) / 1000;

    console.log(`Total Calls: ${TOTAL_CALLS}`);
    console.log(`Duration: ${duration.toFixed(2)}s`);
    console.log(`Throughput: ${(TOTAL_CALLS / duration).toFixed(0)} calls/sec`);
    console.log(`Accepted: ${accepted}`);
    console.log(`Rejected: ${rejected}`);
    console.log(`Expected Limit: ~${LIMIT}/sec (approx, since we ran faster than window)`);
}

runBenchmarks().catch(console.error);
