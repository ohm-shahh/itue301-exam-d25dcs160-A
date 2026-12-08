/**
 * Measures GET /api/v1/hubs response times across 3 cache MISSes and 3 cache HITs.
 * Uses the seeded agent account to invalidate the cache between MISS runs,
 * then restores the hub's original operational state.
 */
const BASE_URL = process.env.API_URL || 'http://localhost:5000/api/v1';

const timedFetch = async (url, options = {}) => {
  const start = performance.now();
  const res = await fetch(url, options);
  const body = await res.json();
  const ms = Number((performance.now() - start).toFixed(2));
  return {
    status: res.status,
    xCache: res.headers.get('x-cache'),
    ms,
    body,
  };
};

const run = async () => {
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'agent@swiftparcel.test',
      password: 'Agent@123',
    }),
  });

  const loginData = await loginRes.json();
  if (!loginRes.ok || !loginData.token) {
    throw new Error(`Agent login failed: ${JSON.stringify(loginData)}`);
  }

  const token = loginData.token;

  // Fetch hubs once to grab a valid hub ID for cache invalidation
  const initial = await timedFetch(`${BASE_URL}/hubs`);
  const targetHubId = initial.body.data[0]._id;

  const invalidateCache = async () => {
    const res = await fetch(`${BASE_URL}/hubs/${targetHubId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Failed to invalidate cache: ${res.status}`);
    }
  };

  // Toggle twice at the end if needed so hub state returns to original
  const misses = [];
  for (let i = 1; i <= 3; i += 1) {
    await invalidateCache();
    const result = await timedFetch(`${BASE_URL}/hubs`);
    misses.push(result);
    console.log(`MISS #${i}: status=${result.status} X-Cache=${result.xCache} time=${result.ms}ms`);
  }

  // Restore original hub operational state (3 toggles above -> 1 more makes 4 = even)
  await invalidateCache();
  // Prime cache with 1 warm-up read after restoring state, then measure 3 HITs
  await timedFetch(`${BASE_URL}/hubs`);

  const hits = [];
  for (let i = 1; i <= 3; i += 1) {
    const result = await timedFetch(`${BASE_URL}/hubs`);
    hits.push(result);
    console.log(`HIT  #${i}: status=${result.status} X-Cache=${result.xCache} time=${result.ms}ms`);
  }

  const avg = (arr) => (arr.reduce((sum, item) => sum + item.ms, 0) / arr.length).toFixed(2);
  console.log(`\nAverage MISS: ${avg(misses)}ms`);
  console.log(`Average HIT:  ${avg(hits)}ms`);
};

run().catch((err) => {
  console.error('Cache measurement failed:', err.message);
  process.exit(1);
});
