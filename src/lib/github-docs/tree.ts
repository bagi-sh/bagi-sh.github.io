/**
 * Extracts numeric prefix for natural sorting.
 * Supports numbers like "01", "01.2", "10", "2"
 */
export function parseNumericPrefix(name: string): { numbers: number[]; baseName: string } {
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
export function compareNames(a: string, b: string): number {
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
export function cleanSegment(segment: string): string {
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
export function formatTitle(name: string): string {
  const noExt = name.replace(/\.(md|mdx)$/i, '');
  const { baseName } = parseNumericPrefix(noExt);
  return baseName
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * Extracts title from markdown content or frontmatter
 */
export function extractTitle(content: string, fallbackName: string): string {
  // Check YAML frontmatter title
  const fmMatch = content.match(/^---\s*\n([\s\S]*?)\n---/);
  if (fmMatch) {
    const titleLine = fmMatch[1].match(/^title:\s*["']?(.*?)["']?$/m);
    if (titleLine && titleLine[1].trim()) {
      return titleLine[1].trim();
    }
  }

  // Check first # Heading
  const h1Match = content.match(/^#\s+(.+)$/m);
  if (h1Match) {
    // Strip markdown formatting if any
    return h1Match[1].replace(/[*_`]/g, '').trim();
  }

  return formatTitle(fallbackName);
}
