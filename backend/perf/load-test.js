/* eslint-disable no-console */
// Test de charge autocannon sur l'endpoint critique GET /api/download/:token/info.
// Pré-requis : un serveur DataShare en écoute (par défaut http://localhost:3001/api).
const fs = require('fs');
const path = require('path');
const autocannon = require('autocannon');

const API = process.env.API || 'http://localhost:3001/api';
const CONNECTIONS = Number(process.env.CONNECTIONS || 50);
const DURATION = Number(process.env.DURATION || 15);

async function setup() {
  const email = `perf_${Date.now()}@datashare.test`;
  const reg = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Password123' }),
  });
  const { accessToken } = await reg.json();

  const form = new FormData();
  form.append('file', new Blob(['contenu de test performance']), 'perf.txt');
  form.append('expiryDays', '7');
  const up = await fetch(`${API}/files`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form,
  });
  const file = await up.json();
  if (!file.token) throw new Error('Setup échoué : ' + JSON.stringify(file));
  return file.token;
}

async function run() {
  const token = await setup();
  const url = `${API}/download/${token}/info`;
  console.log(`Cible : ${url}  (connexions=${CONNECTIONS}, durée=${DURATION}s)`);

  const result = await autocannon({
    url,
    connections: CONNECTIONS,
    duration: DURATION,
    pipelining: 1,
  });

  console.log(autocannon.printResult(result));

  const summary = {
    url,
    connections: CONNECTIONS,
    durationSec: DURATION,
    requestsPerSec: result.requests,
    latencyMs: result.latency,
    throughputBytes: result.throughput,
    errors: result.errors,
    timeouts: result.timeouts,
    non2xx: result.non2xx,
  };
  fs.writeFileSync(path.join(__dirname, 'perf-result.json'), JSON.stringify(summary, null, 2));
  console.log('Résumé écrit dans perf/perf-result.json');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
