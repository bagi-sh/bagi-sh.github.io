import fs from "node:fs";
import path from "node:path";
import type { ProjectEntry } from "../../data/projects";
import type { RawFile } from "./types";

  } catch {
    return null;
  }
}

function hydrateProjectDocs(project: ProjectEntry, payload: DiskCachePayload): ProjectDocs {
  const docsMap = new Map<string, DocItem>();
  for (const item of payload.flatDocs) {
    docsMap.set(item.slug, item);
  }
  return {
    project,
    readmeHtml: payload.readmeHtml,
    tree: payload.tree,
    flatDocs: payload.flatDocs,
    docsMap,
  };
}

function writeDiskCache(project: ProjectEntry, data: ProjectDocs, sourceSignature: string): void {
  if (data.flatDocs.length === 0 && !data.readmeHtml) return;

  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const cacheFile = path.join(CACHE_DIR, `${project.slug}.json`);
    const payload: DiskCachePayload = {
      schemaVersion: CACHE_SCHEMA_VERSION,
      sourceSignature,
      timestamp: Date.now(),
      readmeHtml: data.readmeHtml,
      tree: data.tree,
      flatDocs: data.flatDocs,
    };
    fs.writeFileSync(cacheFile, JSON.stringify(payload), 'utf-8');
  } catch (err) {
    console.warn(`[github-docs] Unable to write disk cache for ${project.slug}:`, err);
  }
}

/**
 * Extracts numeric prefix for natural sorting.
 * Supports numbers like "01", "01.2", "10", "2"
 */
function parseNumericPrefix(name: string): { numbers: number[]; baseName: string } {
  const match = name.match(/^(\d+(?:\.\d+)*)[-_.\s]+(.*)$/);
  if (match) {
    const numParts = match[1].split('.').map((n) => Number.parseFloat(n));
    return { numbers: numParts, baseName: match[2] };
  }
  return { numbers: [], baseName: name };
}

/**
 * Natural comparator comparing segment numbers numerically
 */
function compareNames(a: string, b: string): number {
  const isIndexA = a.toLowerCase().startsWith('index') || a.toLowerCase().startsWith('readme');
  const isIndexB = b.toLowerCase().startsWith('index') || b.toLowerCase().startsWith('readme');
  if (isIndexA && !isIndexB) return -1;
  if (!isIndexA && isIndexB) return 1;

  const parsedA = parseNumericPrefix(a);
  const parsedB = parseNumericPrefix(b);

  if (parsedA.numbers.length > 0 && parsedB.numbers.length > 0) {
    const minLen = Math.min(parsedA.numbers.length, parsedB.numbers.length);
    for (let i = 0; i < minLen; i++) {
      if (parsedA.numbers[i] !== parsedB.numbers[i]) {
        return parsedA.numbers[i] - parsedB.numbers[i];
      }
    }
    if (parsedA.numbers.length !== parsedB.numbers.length) {
      return parsedA.numbers.length - parsedB.numbers.length;
    }
    return parsedA.baseName.localeCompare(parsedB.baseName);
  }

  if (parsedA.numbers.length > 0) return -1;
  if (parsedB.numbers.length > 0) return 1;

  return a.localeCompare(b);
}

/**
 * Cleans a path segment to create a clean URL slug (e.g. "01-getting-started" -> "getting-started")
 */
function cleanSegment(segment: string): string {
  const noExt = segment.replace(/\.(md|mdx)$/i, '');
  const { baseName } = parseNumericPrefix(noExt);
  return baseName
    .toLowerCase()
    .replace(/[^\w-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Generates clean title from folder or file name
 */
function formatTitle(name: string): string {
  const noExt = name.replace(/\.(md|mdx)$/i, '');
  const { baseName } = parseNumericPrefix(noExt);
  return baseName
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

