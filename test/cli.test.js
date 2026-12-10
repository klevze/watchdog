// Runs the real CLI against a fake SFTP client; nothing touches the network.
import { expect } from 'chai';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(here, '..', 'watchdog.js');
const register = pathToFileURL(path.join(here, 'helpers', 'register.js')).href;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const wanted = [
  ...Array.from({ length: 30 }, (_, i) => `f${i}.txt`),
  'src/app.js'
];
const unwanted = [
  '.git/config',
  'node_modules/pkg/index.js',
  'src/node_modules/a.js',
  'vendor/lib.php',
  'src/.env',
  'debug.log'
];
const ignore = ['.git', 'node_modules', 'vendor/', '.env', '**/*.log'];

describe('watchdog CLI', function () {
  this.timeout(30000);

  let tmp;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'watchdog-test-'));
    for (const file of [...wanted, ...unwanted]) {
      const abs = path.join(tmp, 'src', file);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, 'x');
    }
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  // Starts the CLI, waits until `done` holds (or gives up), then stops it.
  async function run({ remoteBaseDir = '/base', args = [], done }) {
    const logFile = path.join(tmp, 'remote.log');
    fs.writeFileSync(logFile, '');
    const config = path.join(tmp, 'config.json');
    fs.writeFileSync(config, JSON.stringify({
      sourceDir: path.join(tmp, 'src'),
      server: { host: 'h', username: 'u', password: 'p', remoteBaseDir },
      ignore,
      initialSync: true,
      concurrency: 2,
      debounceMs: 100
    }));

    const child = spawn(process.execPath, ['--import', register, cli, '--config', config, ...args], {
      cwd: tmp,
      env: { ...process.env, WATCHDOG_FAKE_LOG: logFile }
    });
    let output = '';
    child.stdout.on('data', (d) => { output += d; });
    child.stderr.on('data', (d) => { output += d; });
    const exited = new Promise((resolve) => child.on('exit', resolve));

    const calls = () => fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean);
    const uploads = () => [...new Set(calls().filter((c) => c.startsWith('fastPut ')).map((c) => c.slice(8)))].sort();

    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && !done({ output, uploads: uploads() })) await sleep(100);
    await sleep(1000); // let anything that should not happen show up

    child.kill();
    await exited;
    return { output, calls: calls(), uploads: uploads() };
  }

  const expected = wanted.map((f) => `/base/${f}`).sort();

  it('uploads every file and skips ignored ones at any depth', async () => {
    const result = await run({ done: ({ uploads }) => uploads.length >= expected.length });
    expect(result.uploads).to.deep.equal(expected);
  });

  it('accepts a remoteBaseDir with a trailing slash', async () => {
    const result = await run({
      remoteBaseDir: '/base/',
      done: ({ uploads }) => uploads.length >= expected.length
    });
    expect(result.output).to.not.include('SAFEGUARD');
    expect(result.uploads).to.deep.equal(expected);
  });

  it('does not contact the server in dry-run mode', async () => {
    const result = await run({
      args: ['--dry-run'],
      done: ({ output }) => (output.match(/would upload/g) || []).length >= expected.length
    });
    expect(result.calls).to.deep.equal([]);
    expect((result.output.match(/would upload/g) || []).length).to.be.at.least(expected.length);
  });
});
