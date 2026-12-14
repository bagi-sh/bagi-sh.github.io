const inFlightDocs = new Map<string, Promise<ProjectDocs>>();

const CACHE_DIR = path.resolve(process.cwd(), '.cache/github-docs');
const CACHE_SCHEMA_VERSION = 2;

interface DiskCachePayload {
  schemaVersion?: number;
  sourceSignature: string; // "sha:<commit>" or "local:<maxMtime>"
  timestamp: number;
  readmeHtml: string;
  tree: DocsTreeNode[];
  flatDocs: DocItem[];
}

function getGitHubHeaders(accept = 'application/vnd.github.v3+json'): Record<string, string> {
  const token =
    (typeof process !== 'undefined' && process.env?.GITHUB_TOKEN) ||
    import.meta.env?.GITHUB_TOKEN ||
    '';

  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'bagi-sh-docs-fetcher',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function findLocalBaseDir(project: ProjectEntry): string | null {
  const config = project.docs;
  if (!config?.localPath) return null;

  const docsPath = config.docsPath || 'docs';
  const possibleBases = [
    path.resolve(config.localPath),
    path.resolve(process.cwd(), config.localPath),
    path.resolve('/home/bagi/Projects', config.localPath.replace(/^\.\.\/?/, '')),
  ];

  for (const baseDir of possibleBases) {
    if (fs.existsSync(path.join(baseDir, docsPath))) {
      return baseDir;
    }
  }
  return null;
}

function computeLocalSignature(baseDir: string, docsPath: string, readmeFile: string): string {
  let maxMtime = 0;

  function scanMtime(dir: string) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        scanMtime(full);
      } else if (ent.isFile() && /\.(md|mdx)$/i.test(ent.name)) {
        const stat = fs.statSync(full);
        if (stat.mtimeMs > maxMtime) maxMtime = stat.mtimeMs;
      }
    }
  }

  const fullDocsPath = path.join(baseDir, docsPath);
  if (fs.existsSync(fullDocsPath)) scanMtime(fullDocsPath);

  const fullReadmePath = path.join(baseDir, readmeFile);
  if (fs.existsSync(fullReadmePath)) {
    const stat = fs.statSync(fullReadmePath);
    if (stat.mtimeMs > maxMtime) maxMtime = stat.mtimeMs;
  }

  return `local:${Math.floor(maxMtime)}`;
}

async function fetchLatestCommitSha(repo: string, branch: string): Promise<string | null> {
  try {
    const url = `https://api.github.com/repos/${repo}/commits/${branch}`;
    const res = await fetch(url, {
      headers: getGitHubHeaders('application/vnd.github.sha'),
    });
    if (!res.ok) return null;
    const sha = (await res.text()).trim();
    return sha || null;
  } catch {
    return null;
  }
}

function readDiskCacheRaw(project: ProjectEntry): DiskCachePayload | null {
