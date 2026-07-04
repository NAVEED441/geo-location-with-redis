# Real-Time Device Location Tracker

A small Node.js service that ingests device GPS coordinates and answers radius
queries ("which devices are within N metres of this point?") using **Redis Geo**.

## Stack

- **Node.js 18** (ESM)
- **Express** — HTTP framework
- **ioredis** — async Redis client (promise-based, no synchronous calls)
- **Redis 7** — geospatial storage via `GEOADD` / `GEOSEARCH`
- **Docker Compose** — one command to run everything

## Project structure

```
.
├── docker-compose.yml
├── Dockerfile
├── package.json
└── src
    ├── index.js              # entrypoint: starts HTTP server + graceful shutdown
    ├── app.js                # Express app wiring
    ├── config.js             # env-driven configuration
    ├── redis.js              # shared ioredis client + health check
    ├── validation.js         # coordinate / input validation helpers
    ├── middleware
    │   └── errorHandler.js   # 404 + global error handler
    └── routes
        ├── location.js       # POST /location/:device_id
        ├── nearby.js         # GET  /nearby
        └── health.js         # GET  /health
```

## Configuration

The service is configured entirely through environment variables:

| Variable    | Default                | Description                     |
|-------------|------------------------|---------------------------------|
| `REDIS_URL` | `redis://redis:6379`   | Redis connection URL            |
| `PORT`      | `3000`                 | HTTP port the service listens on|

## How to start

```bash
docker-compose up --build
```

This starts:

- `redis` — official `redis:7-alpine` image (no persistence)
- `app` — this Node.js service, built from the provided `Dockerfile`, waiting
  for Redis to be healthy before it starts.

The API is then available at `http://localhost:3000`.

To run locally without Docker (needs a Redis on `localhost:6379`):

```bash
npm install
cp .env.example .env   # optional
REDIS_URL=redis://localhost:6379 npm start
```

## API

### `POST /location/:device_id`

Store a device's current location.

```bash
curl -X POST http://localhost:3000/location/sensor-a \
  -H "Content-Type: application/json" \
  -d '{ "latitude": 40.7128, "longitude": -74.0060 }'
# -> { "status": "ok" }
```

Validation: `latitude` must be within ±90, `longitude` within ±180, both
required. Invalid input returns `400` with a descriptive `error` message.

### `GET /nearby`

Find devices within `radius` metres of a point (default radius `1000`),
sorted nearest-first.

```bash
# add a couple more devices first
curl -X POST http://localhost:3000/location/camera-3 \
  -H "Content-Type: application/json" \
  -d '{ "latitude": 40.7135, "longitude": -74.0055 }'

curl "http://localhost:3000/nearby?latitude=40.7128&longitude=-74.0060&radius=500"
# -> [
#      { "device_id": "sensor-a", "distance_meters": 0 },
#      { "device_id": "camera-3", "distance_meters": 89.12 }
#    ]
```

Returns `[]` with status `200` when nothing is in range. Missing or invalid
parameters return `400`.

### `GET /health`

```bash
curl http://localhost:3000/health
# -> { "redis": "connected" }   (200)
# or { "redis": "disconnected" } (503) if Redis is unreachable
```

## Assumptions & trade-offs

- **Storage key**: all devices live in a single sorted set `device_locations`
  (a Redis geo set is a sorted set under the hood), as specified. A device's
  location is overwritten on each `POST` — one position per `device_id`.
- **`GEOSEARCH` over `GEORADIUS`**: `GEORADIUS` is deprecated as of Redis 6.2;
  `GEOSEARCH ... BYRADIUS` (available in Redis 7) is the recommended equivalent
  and is used here with `WITHDIST` + `ASC`.
- **Distances** are returned in metres, rounded to 2 decimals.
- **No persistence**: Redis runs without RDB/AOF per the requirements, so
  locations are lost on Redis restart. Fine for a live-tracking cache.
- **No TTL / staleness handling**: locations persist until overwritten. In a
  real smart-city deployment you'd likely expire stale devices (e.g. via a
  companion key with `EXPIRE`, or periodic cleanup), which is out of scope here.
- **Single shared Redis client** with automatic reconnection/backoff. The app
  starts even if Redis is momentarily down; `/health` reflects real
  connectivity and returns `503` when it can't reach Redis.
- **Authentication / rate limiting** are omitted as out of scope for the task.
```
