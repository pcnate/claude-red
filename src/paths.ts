import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';


/**
 * Resolved Claude-related paths on the host.
 */
export interface ClaudePaths {
  claudeDir: string;
  claudeJson: string | null;
}


/**
 * Resolves the ~/.claude directory and ~/.claude.json file paths.
 *
 * @returns Resolved paths for Claude config directory and JSON file
 */
export function resolveClaudePaths(): ClaudePaths {
  const home = os.homedir();
  const claudeDir = path.join( home, '.claude' );
  const claudeJson = path.join( home, '.claude.json' );

  if ( !fs.existsSync( claudeDir ) ) {
    throw new Error( `Cannot find Claude config directory: ${ claudeDir }` );
  }

  return {
    claudeDir,
    claudeJson: fs.existsSync( claudeJson ) ? claudeJson : null,
  };
}


/**
 * Resolves the ~/.npmrc file path if it exists.
 *
 * @returns Absolute path to ~/.npmrc, or null if not found
 */
export function resolveNpmrc(): string | null {
  const npmrc = path.join( os.homedir(), '.npmrc' );
  return fs.existsSync( npmrc ) ? npmrc : null;
}


/**
 * Resolves the path to the bundled docker/ assets directory.
 *
 * @returns Absolute path to the docker/ directory within the package
 */
export function resolveDockerAssetsDir(): string {
  // From dist/paths.js, go up one level to package root, then into docker/
  return path.join( __dirname, '..', 'docker' );
}
