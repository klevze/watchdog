import path from 'path';

export function toRel(sourceDir, p) {
  return path.relative(sourceDir, p).replace(/\\/g, '/');
}

// POSIX form without trailing slashes ("/" stays "/").
export function normalizeBase(dir) {
  const norm = path.posix.normalize(String(dir || '').replace(/\\/g, '/'));
  return norm.replace(/(?!^)\/+$/, '');
}

export function normalizeRemote(remoteBase, relPath) {
  return normalizeBase(`${remoteBase}/${String(relPath || '')}`);
}

export function isSafeRemotePath(remoteBase, rp) {
  const base = normalizeBase(remoteBase);
  const norm = normalizeBase(rp);
  if (norm === base) return true;
  // "." is the login directory: any relative path that does not climb out of it
  if (base === '.') return !path.posix.isAbsolute(norm) && norm !== '..' && !norm.startsWith('../');
  return norm.startsWith(base === '/' ? base : `${base}/`);
}
