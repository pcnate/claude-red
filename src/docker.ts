import { execFileSync, SpawnSyncReturns } from 'child_process';
import { resolveClaudePaths, resolveNpmrc, resolveDockerAssetsDir } from './paths';
import { ResolvedConfig } from './config';

const LOCAL_IMAGE_NAME = 'claude-red';
const REGISTRY_IMAGE = 'ghcr.io/pcnate/claude-red';


/**
 * Checks whether the claude-red Docker image already exists locally.
 *
 * @returns true if the image exists
 */
export function imageExists(): boolean {
  try {
    execFileSync( 'docker', [ 'image', 'inspect', LOCAL_IMAGE_NAME ], { stdio: 'ignore' } );
    return true;
  } catch {
    return false;
  }
}


/**
 * Pulls the claude-red image from GHCR and tags it with the local image name.
 *
 * @param tag - The image tag to pull (defaults to "latest")
 * @returns true if the pull succeeded
 */
export function pullImage( tag: string = 'latest' ): boolean {
  const remoteRef = `${ REGISTRY_IMAGE }:${ tag }`;
  console.log( `Pulling ${ remoteRef }...` );

  try {
    execFileSync( 'docker', [ 'pull', remoteRef ], { stdio: 'inherit' } );
    execFileSync( 'docker', [ 'tag', remoteRef, LOCAL_IMAGE_NAME ], { stdio: 'ignore' } );
    console.log( `Tagged ${ remoteRef } as ${ LOCAL_IMAGE_NAME }.` );
    return true;
  } catch {
    console.warn( `Could not pull ${ remoteRef }, will build locally.` );
    return false;
  }
}


/**
 * Builds the claude-red Docker image from the bundled docker/ assets.
 */
export function buildImage(): void {
  const dockerDir = resolveDockerAssetsDir();
  console.log( `Building ${ LOCAL_IMAGE_NAME } image from ${ dockerDir }...` );
  execFileSync( 'docker', [ 'build', '-t', LOCAL_IMAGE_NAME, dockerDir ], { stdio: 'inherit' } );
  console.log( `Image ${ LOCAL_IMAGE_NAME } built successfully.` );
}


/**
 * Runs the claude-red Docker container with all mounts, caps, and env vars.
 *
 * @param config - Resolved configuration
 * @param passthroughArgs - Additional arguments to pass to claude inside the container
 */
export function runContainer( config: ResolvedConfig, passthroughArgs: string[] ): void {
  const { claudeDir, claudeJson } = resolveClaudePaths();
  const npmrcPath = config.npmrc ? resolveNpmrc() : null;

  const args: string[] = [
    'run', '-it', '--rm',
    '--name', config.containerName,
    '--cap-drop', 'ALL',
    '--cap-add', 'NET_ADMIN',
    '--cap-add', 'SETUID',
    '--cap-add', 'SETGID',
    '--cap-add', 'CHOWN',
    '--cap-add', 'FOWNER',
    '-v', `${ claudeDir }:/home/claude/.claude`,
    '-v', `${ process.cwd() }:/workspace`,
    '-w', '/workspace',
  ];

  // Optional: mount ~/.claude.json
  if ( claudeJson ) {
    args.push( '-v', `${ claudeJson }:/home/claude/.claude.json` );
  }

  // Optional: mount ~/.npmrc
  if ( npmrcPath ) {
    args.push( '-v', `${ npmrcPath }:/home/claude/.npmrc` );
  }

  // Optional: extra allowed domains
  if ( config.allowDomains.length > 0 ) {
    args.push( '-e', `EXTRA_ALLOWED_DOMAINS=${ config.allowDomains.join( ',' ) }` );
  }

  args.push( LOCAL_IMAGE_NAME );

  // Passthrough args go after the image name (appended to CMD)
  if ( passthroughArgs.length > 0 ) {
    args.push( 'claude', '--dangerously-skip-permissions', ...passthroughArgs );
  }

  try {
    execFileSync( 'docker', args, { stdio: 'inherit' } );
  } catch ( err: unknown ) {
    const spawnErr = err as SpawnSyncReturns<Buffer>;
    // Exit code 130 = user pressed Ctrl+C, not an error
    if ( spawnErr.status === 130 ) {
      return;
    }
    // Docker container exited with non-zero — just propagate the exit code
    if ( spawnErr.status != null ) {
      process.exit( spawnErr.status );
    }
    throw err;
  }
}
