// Stand-in for ssh2-sftp-client: records every remote call in WATCHDOG_FAKE_LOG.
import fs from 'fs';

const record = (op, target = '') => fs.appendFileSync(process.env.WATCHDOG_FAKE_LOG, `${op} ${target}\n`);

export default class FakeSFTPClient {
  async connect() { record('connect'); }
  async fastPut(local, remote) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    record('fastPut', remote);
  }
  async put(body, remote) { record('put', remote); }
  async delete(remote) { record('delete', remote); }
  async mkdir(remote) { record('mkdir', remote); }
  async rmdir(remote) { record('rmdir', remote); }
  async list() { return []; }
  async end() {}
}
