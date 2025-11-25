# tx2-ecs Benchmarks

Performance benchmarks for the [tx2-ecs](https://www.npmjs.com/package/tx2-ecs) npm package - a high-performance Entity Component System for TypeScript/JavaScript.

## Benchmark Results

### Standard ECS Operations

```
Creation (100,000 entities):      115.65 ms  →  864,707 entities/sec
Iteration (100,000 entities):     837.07 ms  →  11,946,408 entity-updates/sec
                                               (100 frames avg: 8.37 ms/frame)
Deletion (100,000 entities):      29.69 ms   →  3,368,061 entities/sec
```

### Delta Compression

```
Full Snapshot Size:               2.28 MB
Time to Generate:                 28.95 ms
Delta Snapshot Size (10% change): 196.22 KB
Compression Ratio:                11.9x
```

### Rate Limiting

```
Total Calls:                      100,000
Duration:                         0.28s
Throughput:                       357,227 calls/sec
Accepted:                         1,000
Rejected:                         99,000
Expected Limit:                   ~1,000/sec
```

## Running the Benchmarks

### Prerequisites

```bash
npm install
```

### Run Individual Benchmarks

```bash
# Standard ECS operations (creation, iteration, deletion)
node dist/standard.js

# Delta compression performance
node dist/delta_compression.js

# Rate limiting throughput
node dist/rate_limiting.js
```

## About tx2-ecs

tx2-ecs is a high-performance Entity Component System designed for real-time applications, game development, and simulations. These benchmarks demonstrate its capabilities in:

- **Entity Management**: Fast creation, iteration, and deletion of entities
- **Delta Compression**: Efficient network synchronization with 11.9x compression ratios
- **Rate Limiting**: Built-in rate limiting with high throughput handling

## License

ISC

## Links

- [tx2-ecs on npm](https://www.npmjs.com/package/tx2-ecs)
