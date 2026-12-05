const baseUrl = (process.env.API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
const runs = Math.max(1, Number(process.env.BENCHMARK_RUNS || 20));

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD as environment variables. Do not place credentials in this file.');
  process.exit(1);
}

const loginResponse = await fetch(`${baseUrl}/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const login = await loginResponse.json();
if (!loginResponse.ok || !login.token) {
  console.error('Login failed:', login.error || login.message || loginResponse.status);
  process.exit(1);
}

const endpoints = [
  '/dashboard/stats',
  '/reports/summary',
  '/reports/events',
  '/analytics/resource-utilization',
  '/analytics/forecast',
  '/analytics/vendor-performance',
];
const results = [];
for (const endpoint of endpoints) {
  const times = [];
  let failed = 0;
  for (let i = 0; i < runs; i += 1) {
    const start = performance.now();
    const response = await fetch(`${baseUrl}${endpoint}`, {
      headers: { Authorization: `Bearer ${login.token}` },
    });
    times.push(performance.now() - start);
    if (!response.ok) failed += 1;
    await response.arrayBuffer();
  }
  times.sort((a, b) => a - b);
  const average = times.reduce((sum, value) => sum + value, 0) / times.length;
  results.push({ endpoint, runs, averageMs: average.toFixed(1), p95Ms: times[Math.min(times.length - 1, Math.ceil(times.length * 0.95) - 1)].toFixed(1), failures: failed });
}
console.table(results);
