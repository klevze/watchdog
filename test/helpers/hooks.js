export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'ssh2-sftp-client') {
    return { url: new URL('./fake-sftp.js', import.meta.url).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
