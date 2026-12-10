import { minimatch } from 'minimatch';

// Builds a matcher for paths relative to sourceDir (forward slashes), following
// the familiar .gitignore conventions:
//   "node_modules"  no slash: matches that name at any depth
//   "vendor/"       trailing slash: matches directories only
//   "public/files"  inner or leading slash: relative to sourceDir
// A matched directory ignores everything inside it.
export function createIgnore(patterns = []) {
  const rules = patterns.map((raw) => {
    let glob = String(raw).replace(/\\/g, '/').replace(/^\.\//, '');
    const dirOnly = glob.endsWith('/');
    glob = glob.replace(/\/+$/, '');
    const anchored = glob.includes('/');
    glob = glob.replace(/^\/+/, '');
    return { glob, dirOnly, anchored };
  });

  return function isIgnored(relPath, isDirectory = false) {
    // the source directory itself, and anything outside it, is never ignored
    if (!relPath || relPath === '..' || relPath.startsWith('../')) return false;
    const segments = relPath.split('/');
    return segments.some((name, i) => {
      const prefix = segments.slice(0, i + 1).join('/');
      const prefixIsDir = i < segments.length - 1 || isDirectory;
      return rules.some((r) =>
        (!r.dirOnly || prefixIsDir) &&
        minimatch(r.anchored ? prefix : name, r.glob, { dot: true }));
    });
  };
}
