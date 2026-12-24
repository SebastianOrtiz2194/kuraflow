#!/usr/bin/env node
// How much memory the running app takes, how fast it started and how fast it answers.
// Usage: node scripts/measure.mjs [compose project] [seconds of load]
// It signs up one made-up learner, reads the pages' data with 16 requests at a time, and changes nothing else.
import { execFileSync } from 'node:child_process';

const [project = 'kuraflow', seconds = '20'] = process.argv.slice(2);
const API = 'http://localhost:8080/api';
const SITE = { origin: 'http://localhost:3000' };
const AT_ONCE = 16;
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e9 }).trim();

const containers = docker('ps', '--filter', `label=com.docker.compose.project=${project}`, '--format', '{{.Names}}|{{.Label "com.docker.compose.service"}}')
  .split('\n').filter(Boolean).map(line => line.split('|')).sort((a, b) => a[1].localeCompare(b[1]));
if (containers.length === 0) throw new Error(`Nothing runs in the compose project "${project}"`);

/** What the containers really hold. Docker's own number also has files that the system drops when somebody needs the space. */
function memory() {
  return containers.map(([name, service]) => {
    const of = file => docker('exec', name, 'cat', `/sys/fs/cgroup/${file}`);
    const stat = Object.fromEntries(of('memory.stat').split('\n').map(line => line.split(' ')).map(([key, value]) => [key, Number(value)]));
    return [service, (Number(of('memory.current')) - stat.file + stat.shmem) / 1024 ** 2];
  });
}

/** Processor time that the containers used so far, in ms. A busy computer makes answers slow, but it doesn't change this. */
const cpuTime = () => containers.reduce((total, [name]) =>
  total + Number(/usage_usec (\d+)/.exec(docker('exec', name, 'cat', '/sys/fs/cgroup/cpu.stat'))[1]) / 1000, 0);

const startTime = name => {
  const [, text] = /Started \w+ in ([\d.]+) seconds/.exec(docker('logs', name)) ?? [];
  return text ? Number(text) : null;
};

async function signUp() {
  const response = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { ...SITE, 'content-type': 'application/json' },
    body: JSON.stringify({ email: `measure-${Date.now()}@example.com`, password: `Measure-${Date.now()}`, displayName: 'Measure' }),
  });
  if (!response.ok) throw new Error(`Sign-up answered ${response.status}`);
  return response.headers.getSetCookie().map(cookie => cookie.split(';')[0]).join('; ');
}

async function load(cookie) {
  const get = async path => (await fetch(API + path, { headers: { ...SITE, cookie } })).json();
  const [language] = await get('/content/languages');
  const [level] = (await get(`/content/levels?languageId=${language.id}`)).content;
  const [module] = (await get(`/content/modules?levelId=${level.id}`)).content;
  const paths = ['/users/me', '/progress', '/progress/srs/cards/due', '/gamification/profile/me', '/gamification/quests/daily',
    '/gamification/profile/me/heatmap?days=30', '/gamification/leaderboard/weekly', `/content/lessons?moduleId=${module.id}`];

  const run = async duration => {
    const times = [];
    let failed = 0;
    let next = 0;
    const end = performance.now() + duration;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (performance.now() < end) {
        const start = performance.now();
        const response = await fetch(API + paths[next++ % paths.length], { headers: { ...SITE, cookie } }).catch(() => null);
        await response?.arrayBuffer();
        if (response?.ok) times.push(performance.now() - start);
        else failed++;
      }
    }));
    times.sort((a, b) => a - b);
    const at = share => Math.round(times[Math.floor(times.length * share)]);
    return { answers: times.length, perSecond: Math.round((times.length / duration) * 1000), median: at(0.5), p95: at(0.95), failed };
  };
  await run(8_000); // Java is slow until it is warm.
  const before = cpuTime();
  const result = await run(Number(seconds) * 1000);
  return { ...result, cpu: (cpuTime() - before) / result.answers };
}

const idle = memory();
const speed = await load(await signUp());
const busy = Object.fromEntries(memory());
const sum = rows => Math.round(rows.reduce((total, [, value]) => total + value, 0));

console.log('service'.padEnd(24), 'quiet'.padStart(8), 'after use'.padStart(10), 'start'.padStart(8));
idle.forEach(([service, value], i) => {
  const started = startTime(containers[i][0]);
  console.log(service.padEnd(24), `${Math.round(value)} MB`.padStart(8), `${Math.round(busy[service])} MB`.padStart(10), (started ? `${Math.round(started)} s` : '').padStart(8));
});
console.log('all'.padEnd(24), `${sum(idle)} MB`.padStart(8), `${sum(Object.entries(busy))} MB`.padStart(10));
console.log(`${speed.perSecond} answers a second. Half of them within ${speed.median} ms, 95% within ${speed.p95} ms, ${speed.failed} failed.`);
console.log(`Each answer costs ${speed.cpu.toFixed(1)} ms of processor time.`);
