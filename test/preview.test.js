const test = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { once } = require('node:events');
const http = require('node:http');
const net = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { getLocalIp } = require('../dist/getLocalIp');
const { detectFramework } = require('../dist/detectFramework');
const { detectPort } = require('../dist/detectPort');
const { responds, checkReachability } = require('../dist/checkReachable');
const { parseLocalUrl, phoneAddress } = require('../dist/index');
const { getFrameworkSuggestion } = require('../dist/messages');

test('Vite hint preserves the argument separator in Windows PowerShell', () => {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  assert.equal(getFrameworkSuggestion('vite'), `${npm} run dev -- --host 0.0.0.0`);
});

const cli = (...args) => promisify(execFile)(process.execPath,
  [require.resolve('../bin/web-phone-preview.js'), ...args], { timeout: 10000 });

async function listen(t, server, host = '127.0.0.1') {
  server.listen(0, host);
  await once(server, 'listening');
  t.after(() => server.close());
  return server.address().port;
}

test('CLI version follows package.json', async () => {
  assert.equal((await cli('--version')).stdout.trim(), require('../package.json').version);
});

for (const args of [['--port', '0'], ['-p', '65536'], ['-p', '80junk'], ['-p', '-2'],
  ['-f', 'unknown'], ['-p', '3000', '--url', 'http://localhost'], ['--ip', '127.0.0.1']]) {
  test(`rejects ${args.join(' ')}`, async () => {
    await assert.rejects(cli(...args), err => err.code === 1 && !err.stdout && !!err.stderr);
  });
}

test('detects frameworks and handles malformed or missing manifests', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const file = path.join(dir, 'package.json');
  assert.equal(detectFramework(dir), null);
  fs.writeFileSync(file, '{');
  assert.equal(detectFramework(dir), null);
  for (const [dep, name] of [['vite', 'vite'], ['next', 'next'], ['react-scripts', 'cra']]) {
    fs.writeFileSync(file, JSON.stringify({ devDependencies: { [dep]: 'latest' } }));
    assert.equal(detectFramework(dir), name);
  }
});

test('prefers physical LAN, supports overrides and IPv6 fallback', () => {
  const interfaces = {
    'vEthernet (WSL)': [{ address: '172.21.0.1' }],
    wifi: [{ address: 'fe80::1' }, { address: 'fd00::1' }, { address: '192.168.0.5' }],
  };
  assert.equal(getLocalIp(undefined, interfaces), '192.168.0.5');
  assert.equal(getLocalIp('172.21.0.1', interfaces), '172.21.0.1');
  assert.equal(getLocalIp(undefined, { wifi: interfaces.wifi.slice(0, 2) }), 'fd00::1');
  assert.throws(() => getLocalIp(undefined, {}), /No LAN/);
});

test('HTTPS, path, query and fragment survive IPv6 substitution', () => {
  const url = parseLocalUrl('https://localhost:4443/a%20b?key=1#tab', 'fd00::2');
  assert.equal(phoneAddress(url, 'fd00::2'), 'https://[fd00::2]:4443/a%20b?key=1#tab');
});

test('rejects malformed, external and credential-bearing URLs', () => {
  for (const input of ['invalid', 'http://example.org', 'ftp://localhost', 'http://me:p@localhost', 'http://localhost:0']) {
    assert.throws(() => parseLocalUrl(input, '192.168.0.5'));
  }
});

test('falls back after framework default; explicit ports never fall back', async () => {
  const ports = [];
  const check = async port => {
    ports.push(port);
    return { reachable: port === 3000, localhostBound: false };
  };
  assert.equal((await detectPort('vite', 'localhost', 'http:', undefined, check)).port, 3000);
  assert.deepEqual(ports, [5173, 3000]);
  await assert.rejects(detectPort('vite', 'localhost', 'http:', 8888, check), /8888/);
  assert.deepEqual(ports, [5173, 3000, 8888]);
});

test('ignores non-HTTP listeners', async t => {
  const port = await listen(t, net.createServer(socket => socket.end('hello')));
  assert.equal(await responds('127.0.0.1', port, 'http:'), false);
});

test('reports localhost-only binding separately from LAN availability', async t => {
  const port = await listen(t, http.createServer((req, res) => res.end()));
  assert.deepEqual(await checkReachability(port, '127.0.0.2', 'http:'),
    { reachable: false, localhostBound: true });
});

test('localhost-only servers produce diagnostics instead of an unusable QR or URL', async t => {
  let ip;
  try { ip = getLocalIp(); } catch { return t.skip('No LAN interface'); }
  const requests = [];
  const port = await listen(t, http.createServer((req, res) => {
    requests.push([req.method, req.url]);
    res.end();
  }));
  const args = ['--url', `http://localhost:${port}/app?q=secret#tab`];
  const result = await cli(...args, '--json', '--verbose');
  const data = JSON.parse(result.stdout);
  assert.equal(data.phoneUrl, `http://${net.isIPv6(ip) ? `[${ip}]` : ip}:${port}/app?q=secret#tab`);
  assert.equal(data.reachable, false);
  assert.equal(data.localhostBound, true);
  assert.doesNotMatch(result.stderr, /secret/);
  for (const flags of [[], ['--no-qr']]) {
    await assert.rejects(cli(...args, '--framework', 'vite', ...flags), err =>
      err.code === 1 && !err.stdout && /localhost only.*--host/.test(err.stderr));
  }
  assert.deepEqual(requests, Array(3).fill(['HEAD', '/']));
});

test('LAN server produces a clean URL and terminal QR code', async t => {
  let ip;
  try { ip = getLocalIp(); } catch { return t.skip('No LAN interface'); }
  const port = await listen(t, http.createServer((req, res) => res.end()), ip);
  const args = ['--port', String(port)];
  const plain = await cli(...args, '--no-qr');
  assert.equal(plain.stdout.trim(), `http://${net.isIPv6(ip) ? `[${ip}]` : ip}:${port}/`);
  assert.match((await cli(...args)).stdout, /\x1b\[40m/);
});
