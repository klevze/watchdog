import { expect } from 'chai';
import { createIgnore } from '../lib/ignore.js';
import { createQueue } from '../lib/queue.js';
import { normalizeBase, normalizeRemote, isSafeRemotePath } from '../lib/paths.js';

describe('createIgnore', () => {
  const isIgnored = createIgnore(['node_modules', '.env', 'vendor/', 'bootstrap/cache', '/old', '**/*.log', '*.tmp']);

  it('matches a bare name and its contents at any depth', () => {
    for (const p of ['node_modules', 'node_modules/a/b.js', 'x/node_modules/a.js', '.env', 'x/y/.env']) {
      expect(isIgnored(p), p).to.equal(true);
    }
    expect(isIgnored('node_modules_backup/a.js')).to.equal(false);
  });

  it('applies a trailing slash to directories only', () => {
    expect(isIgnored('vendor', true)).to.equal(true);
    expect(isIgnored('x/vendor/lib.php')).to.equal(true);
    expect(isIgnored('vendor', false)).to.equal(false);
  });

  it('anchors patterns containing a slash to the source directory', () => {
    expect(isIgnored('bootstrap/cache/app.php')).to.equal(true);
    expect(isIgnored('x/bootstrap/cache/app.php')).to.equal(false);
    expect(isIgnored('old/a.txt')).to.equal(true);
    expect(isIgnored('x/old/a.txt')).to.equal(false);
  });

  it('matches extension globs at any depth', () => {
    expect(isIgnored('a.log')).to.equal(true);
    expect(isIgnored('x/y/a.log')).to.equal(true);
    expect(isIgnored('x/y/a.tmp')).to.equal(true);
  });

  it('keeps backslash escapes in patterns', () => {
    const escaped = createIgnore(['data\\[1\\].json']);
    expect(escaped('data[1].json')).to.equal(true);
    expect(escaped('x/data[1].json')).to.equal(true);
    expect(escaped('data1.json')).to.equal(false);
  });

  it('never ignores the source directory or paths outside it', () => {
    const all = createIgnore(['**', '.*']);
    expect(all('')).to.equal(false);
    expect(all('../x')).to.equal(false);
  });
});

describe('createQueue', () => {
  it('runs every task without exceeding the concurrency limit', async () => {
    let running = 0;
    let peak = 0;
    const done = [];
    await new Promise((resolve) => {
      const queue = createQueue(async (n) => {
        peak = Math.max(peak, ++running);
        await new Promise((r) => setTimeout(r, 2));
        running--;
        done.push(n);
        if (done.length === 25) resolve();
      }, 3);
      for (let i = 0; i < 25; i++) queue.push(i);
    });
    expect(done).to.have.length(25);
    expect(peak).to.equal(3);
  });
});

describe('remote paths', () => {
  it('drops trailing slashes but keeps the root', () => {
    expect(normalizeBase('/var/www/')).to.equal('/var/www');
    expect(normalizeBase('/')).to.equal('/');
    expect(normalizeRemote('/var/www/', '')).to.equal('/var/www');
  });

  it('accepts paths inside the base however the base is written', () => {
    for (const base of ['/var/www', '/var/www/', '/', './', 'site/']) {
      expect(isSafeRemotePath(base, normalizeRemote(base, 'a/b.txt')), base).to.equal(true);
    }
  });

  it('rejects paths outside the base', () => {
    expect(isSafeRemotePath('/var/www/', '/var/www-other/a')).to.equal(false);
    expect(isSafeRemotePath('/var/www', normalizeRemote('/var/www', '../a'))).to.equal(false);
    expect(isSafeRemotePath('.', '../a')).to.equal(false);
    expect(isSafeRemotePath('.', '/etc/passwd')).to.equal(false);
  });
});
