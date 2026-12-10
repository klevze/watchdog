import fs from 'fs';
import path from 'path';
import ftp from 'basic-ftp';

// Plain FTP adapter (non-TLS). Uses basic-ftp with secure=false by default.
export default function ftpAdapter(server = {}, env = process.env) {
  let client = null;
  let home = '/';

  // ensureDir() changes the working directory, so only ever hand out absolute paths
  const absolute = (p) => path.posix.resolve(home, String(p).replace(/\\/g, '/'));

  async function connect() {
    client = new ftp.Client();
    client.ftp.verbose = false;
    const host = server.host;
    const port = server.port || 21;
    const user = server.username || env.WATCHDOG_FTP_USER;
    const password = server.password || env.WATCHDOG_FTP_PASSWORD;
    const secure = false;
    await client.access({ host, port, user, password, secure });
    home = await client.pwd();
    return adapter;
  }

  async function fastPut(localPath, remotePath) {
    const remote = absolute(remotePath);
    await client.ensureDir(remote.substring(0, remote.lastIndexOf('/')) || '/');
    await client.uploadFrom(localPath, remote);
  }

  async function put(bufferOrStream, remotePath) {
    const remote = absolute(remotePath);
    if (bufferOrStream instanceof Buffer) {
      const tmp = `.__watchdog_tmp_${Date.now()}`;
      fs.writeFileSync(tmp, bufferOrStream);
      await fastPut(tmp, remote);
      fs.unlinkSync(tmp);
    } else {
      await client.uploadFrom(bufferOrStream, remote);
    }
  }

  async function deleteRemote(remotePath) {
    try { await client.remove(absolute(remotePath)); } catch (e) { /* ignore */ }
  }

  async function mkdir(remoteDir) {
    const d = absolute(remoteDir);
    await client.ensureDir(d);
  }

  async function rmdir(remoteDir) {
    try { await client.removeDir(absolute(remoteDir)); } catch (e) { /* ignore */ }
  }

  async function list(remoteDir) {
    try { return await client.list(absolute(remoteDir)); } catch (e) { return []; }
  }

  async function end() { try { client.close(); } catch (e) {} client = null; }

  const adapter = { connect, fastPut, put, delete: deleteRemote, mkdir, rmdir, list, end };
  return adapter;
}
