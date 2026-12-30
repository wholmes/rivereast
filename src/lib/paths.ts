const BASE = import.meta.env.BASE_URL;

function basePrefix(): string {
  return BASE.endsWith('/') ? BASE.slice(0, -1) : BASE;
}

/** Prefix an internal path with Astro's `base` (needed for GitHub Pages project sites). */
export function withBase(path: string): string {
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('mailto:') ||
    path.startsWith('tel:') ||
    path.startsWith('#')
  ) {
    return path;
  }

  const hashIndex = path.indexOf('#');
  const pathname = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
  const base = basePrefix();

  if (pathname === '/' || pathname === '') {
    return `${base || ''}/`.replace(/^\/\//, '/') + hash;
  }

  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${normalized}${hash}`;
}

/** Remove the configured base (and a trailing `.html`) so nav matching still works. */
export function stripBase(pathname: string): string {
  const base = basePrefix();
  let path = pathname;

  if (base && (path === base || path.startsWith(`${base}/`))) {
    path = path.slice(base.length) || '/';
  }

  if (path.endsWith('.html')) {
    path = path.slice(0, -5) || '/';
  }

  if (path.length > 1) {
    path = path.replace(/\/$/, '');
  }

  return path || '/';
}

export function isPreviewBuild(): boolean {
  return BASE !== '/';
}
