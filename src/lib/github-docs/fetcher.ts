import fs from "node:fs";
import path from "node:path";
import type { ProjectEntry } from "../../data/projects";
import type { RawFile } from "./types";

/**
 * Discovers and reads files locally or from GitHub
 */
export async function loadRawFiles(project: ProjectEntry): Promise<{ files: RawFile[]; readme: string }> {
  const config = project.docs;
  if (!config) return { files: [], readme: '' };

  const docsPath = config.docsPath || 'docs';
  const readmeFile = config.readmeFile || 'README.md';

  // 1. Try local filesystem fallback
  if (config.localPath) {
    const possibleBases = [
      path.resolve(config.localPath),
      path.resolve(process.cwd(), config.localPath),
      path.resolve('/home/bagi/Projects', config.localPath.replace(/^\.\.\/?/, '')),
    ];

    for (const baseDir of possibleBases) {
      const fullDocsPath = path.join(baseDir, docsPath);
      if (fs.existsSync(fullDocsPath)) {
        const files: RawFile[] = [];

        function scanDir(currentDir: string, relPrefix = '') {
          const entries = fs.readdirSync(currentDir, { withFileTypes: true });
          for (const ent of entries) {
            const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
            const full = path.join(currentDir, ent.name);
            if (ent.isDirectory()) {
              scanDir(full, rel);
            } else if (ent.isFile() && /\.(md|mdx)$/i.test(ent.name)) {
              const content = fs.readFileSync(full, 'utf-8');
              files.push({ relativePath: rel, content });
            }
          }
        }

        scanDir(fullDocsPath);

        let readme = '';
        const fullReadmePath = path.join(baseDir, readmeFile);
        if (fs.existsSync(fullReadmePath)) {
          readme = fs.readFileSync(fullReadmePath, 'utf-8');
        }

        return { files, readme };
      }
    }
  }

  // 2. Fetch from GitHub API and Raw GitHub
  const repo = config.repo;
  const branch = config.branch || 'main';
  const token =
    (typeof process !== 'undefined' && process.env?.GITHUB_TOKEN) ||
    import.meta.env?.GITHUB_TOKEN ||
    '';

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'bagi-sh-docs-fetcher',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const treeUrl = `https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`;
    const res = await fetch(treeUrl, { headers });
    if (!res.ok) {
      console.warn(`[github-docs] Failed to fetch tree for ${repo}: ${res.statusText}`);
      return { files: [], readme: '' };
    }

    const treeData = (await res.json()) as { tree?: Array<{ path: string; type: string }> };
    const tree = treeData.tree || [];

    const prefix = docsPath.endsWith('/') ? docsPath : `${docsPath}/`;
    const docEntries = tree.filter(
      (item) => item.type === 'blob' && item.path.startsWith(prefix) && /\.(md|mdx)$/i.test(item.path)
    );

    const files: RawFile[] = await Promise.all(
      docEntries.map(async (item) => {
        const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/${item.path}`;
        const rawRes = await fetch(rawUrl, { headers });
        const content = rawRes.ok ? await rawRes.text() : '';
        const relativePath = item.path.slice(prefix.length);
        return { relativePath, content };
      })
    );

    let readme = '';
    const readmeEntry = tree.find((item) => item.path.toLowerCase() === readmeFile.toLowerCase());
    if (readmeEntry) {
      const readmeUrl = `https://raw.githubusercontent.com/${repo}/${branch}/${readmeEntry.path}`;
      const readmeRes = await fetch(readmeUrl, { headers });
      if (readmeRes.ok) {
        readme = await readmeRes.text();
      }
    }

    return { files, readme };
  } catch (err) {
    console.error(`[github-docs] Error fetching repository ${repo}:`, err);
    return { files: [], readme: '' };
  }
}
