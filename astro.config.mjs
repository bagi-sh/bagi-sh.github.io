import { defineConfig } from "astro/config";
import { execSync } from "node:child_process";

let gitCommit = "dev";
try {
  gitCommit = execSync("git rev-parse --short HEAD", {
    encoding: "utf-8",
  }).trim();
} catch {
  // Fallback when git metadata is unavailable
}

// https://astro.build/config
export default defineConfig({
  site: "https://bagi-sh.github.io",
  vite: {
    define: {
      __GIT_COMMIT__: JSON.stringify(gitCommit),
    },
  },
  i18n: {
    defaultLocale: "pt",
    locales: ["pt", "en"],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
  markdown: {
    shikiConfig: {
      theme: "github-dark",
      langs: [
        "c",
        "cpp",
        "bash",
        "shell",
        "json",
        "markdown",
        "typescript",
        "rust",
        "javascript",
        "html",
        "css",
        "java",
      ],
      wrap: true,
    },
  },
});
