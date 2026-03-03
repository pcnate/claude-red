import * as fs from 'fs';
import * as path from 'path';


/**
 * Resolved configuration for a claude-red session.
 */
export interface ResolvedConfig {
  containerName: string;
  allowDomains: string[];
  npmrc: boolean;
}


/**
 * Shape of the .claude-red.json config file.
 */
interface ConfigFile {
  containerName?: string;
  allowDomains?: string[];
  npmrc?: boolean;
}


/**
 * CLI flags that can override config file values.
 */
export interface CliFlags {
  name?: string;
  allow?: string[];
  npmrc?: boolean;
}


/**
 * Reads .claude-red.json from the current working directory (if present)
 * and merges it with CLI flags. CLI flags take precedence.
 *
 * @param cliFlags - Flags parsed from the command line
 * @returns Fully resolved configuration
 */
export function resolveConfig( cliFlags: CliFlags ): ResolvedConfig {
  const configPath = path.join( process.cwd(), '.claude-red.json' );
  let file: ConfigFile = {};

  if ( fs.existsSync( configPath ) ) {
    try {
      const raw = fs.readFileSync( configPath, 'utf-8' );
      file = JSON.parse( raw ) as ConfigFile;
    } catch {
      console.warn( `Warning: Could not parse .claude-red.json, using defaults.` );
    }
  }

  // Merge allowDomains: combine config + CLI, deduplicate
  const configDomains = file.allowDomains ?? [];
  const cliDomains = cliFlags.allow ?? [];
  const allDomains = [ ...new Set( [ ...configDomains, ...cliDomains ] ) ];

  return {
    containerName: cliFlags.name ?? file.containerName ?? 'claude-red',
    allowDomains: allDomains,
    npmrc: cliFlags.npmrc ?? file.npmrc ?? true,
  };
}
