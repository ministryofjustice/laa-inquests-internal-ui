// SassPlugin type definitions

import type { NodePackageImporter } from "sass";

export interface SassPluginOptions {
  resolveDir?: string;
  importers?: NodePackageImporter[];
  loadPaths?: string[];
  quietDeps?: boolean;
  transform?: (source: string) => string;
  // Add other possible options
}
