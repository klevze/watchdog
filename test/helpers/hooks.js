const fakes = { 'ssh2-sftp-client': './fake-sftp.js', 'basic-ftp': './fake-ftp.js' };

export async function resolve(specifier, context, nextResolve) {
  if (Object.hasOwn(fakes, specifier)) {
    return { url: new URL(fakes[specifier], import.meta.url).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
