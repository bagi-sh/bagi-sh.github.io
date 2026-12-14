import type { ProjectEntry } from "../../data/projects";

export interface DocItem {
  rawPath: string; // e.g. "01-getting-started/01-installation.md"
  slug: string; // e.g. "getting-started/installation" (or "" for index.md)
  fullSlug: string; // e.g. "/en/docs/syncdap/getting-started/installation/"
  title: string;
  rawContent: string;
  renderedHtml: string;
  prev?: { title: string; fullSlug: string };
  next?: { title: string; fullSlug: string };
  breadcrumbs: Array<{ label: string; href?: string }>;
}

export interface DocsTreeNode {
  type: 'folder' | 'file';
  name: string; // Clean display name (e.g. "Getting Started")
  path: string; // Relative path in tree
  slug?: string;
  fullSlug?: string;
  title?: string;
  children?: DocsTreeNode[];
  isRoot?: boolean;
}

export interface ProjectDocs {
  project: ProjectEntry;
  readmeHtml: string;
  tree: DocsTreeNode[];
  flatDocs: DocItem[];
  docsMap: Map<string, DocItem>;
}


export interface RawFile {
  relativePath: string;
  content: string;
}
