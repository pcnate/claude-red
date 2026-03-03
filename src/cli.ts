#!/usr/bin/env node

import * as path from 'path';
import * as fs from 'fs';
import { Command } from 'commander';
import { resolveConfig } from './config';
import { imageExists, buildImage, pullImage, runContainer } from './docker';


/**
 * Reads the package version from package.json.
 *
 * @returns The version string from package.json
 */
function getPackageVersion(): string {
  const pkgPath = path.join( __dirname, '..', 'package.json' );
  const pkg = JSON.parse( fs.readFileSync( pkgPath, 'utf-8' ) );
  return pkg.version;
}

const program = new Command();

program
  .name( 'claude-red' )
  .description( 'Sandboxed Claude Code in a can — network-locked Docker container with permission bypass' )
  .version( getPackageVersion() )
  .option( '--build', 'Force rebuild the Docker image' )
  .option( '--allow <domain>', 'Add domain to network whitelist (repeatable)', collect, [] )
  .option( '--no-npmrc', 'Skip mounting ~/.npmrc into the container' )
  .option( '--name <name>', 'Custom Docker container name' )
  .allowUnknownOption( true )
  .action( ( opts ) => {
    const config = resolveConfig({
      name: opts.name,
      allow: opts.allow,
      npmrc: opts.npmrc,
    });

    if ( opts.build ) {
      // --build flag: always build locally
      buildImage();
    } else if ( !imageExists() ) {
      // No local image: try pulling from registry, fall back to local build
      if ( !pullImage() ) {
        buildImage();
      }
    }

    // Everything after -- is passed through to claude
    const passthroughArgs = program.args;

    runContainer( config, passthroughArgs );
  });


/**
 * Collects repeatable option values into an array.
 *
 * @param value - The current option value
 * @param previous - Previously collected values
 * @returns Updated array with the new value appended
 */
function collect( value: string, previous: string[] ): string[] {
  return [ ...previous, value ];
}

program.parse();
