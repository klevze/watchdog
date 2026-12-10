import './helpers/register.js';
import { expect } from 'chai';
import { calls } from './helpers/fake-ftp.js';

for (const type of ['ftp', 'ftps']) {
  describe(`${type} transport paths`, () => {
    let transport;

    beforeEach(async () => {
      const { default: adapter } = await import(`../lib/transports/${type}.js`);
      transport = adapter({ host: 'h', username: 'u', password: 'p' }, {});
      await transport.connect();
      calls.length = 0;
    });

    it('resolves relative destinations against the login directory', async () => {
      await transport.fastPut('local', 'a.txt');
      await transport.fastPut('local', 'sub/b.txt');
      await transport.fastPut('local', 'sub/c.txt');
      await transport.delete('sub/b.txt');
      await transport.rmdir('sub');
      await transport.list('.');
      expect(calls.filter((c) => !c.startsWith('ensureDir'))).to.deep.equal([
        'upload /home/deploy/a.txt',
        'upload /home/deploy/sub/b.txt',
        'upload /home/deploy/sub/c.txt',
        'remove /home/deploy/sub/b.txt',
        'removeDir /home/deploy/sub',
        'list /home/deploy'
      ]);
    });

    it('leaves absolute destinations as they are', async () => {
      await transport.mkdir('/var/www/sub');
      await transport.fastPut('local', '/var/www/sub/a.txt');
      expect(calls).to.deep.equal([
        'ensureDir /var/www/sub',
        'ensureDir /var/www/sub',
        'upload /var/www/sub/a.txt'
      ]);
    });
  });
}
