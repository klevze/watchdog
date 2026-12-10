// Stand-in for basic-ftp that, like the real one, resolves relative paths against
// a working directory which ensureDir() changes. Records where each operation lands.
import path from 'path';

export const calls = [];

class Client {
  constructor() {
    this.ftp = {};
    this.cwd = '/home/deploy';
  }
  at(p) { return path.posix.resolve(this.cwd, p); }
  async access() {}
  async pwd() { return this.cwd; }
  async ensureDir(dir) { this.cwd = this.at(dir); calls.push(`ensureDir ${this.cwd}`); }
  async uploadFrom(local, remote) { calls.push(`upload ${this.at(remote)}`); }
  async remove(remote) { calls.push(`remove ${this.at(remote)}`); }
  async removeDir(remote) { calls.push(`removeDir ${this.at(remote)}`); }
  async list(remote) { calls.push(`list ${this.at(remote)}`); return []; }
  close() {}
}

export default { Client };
