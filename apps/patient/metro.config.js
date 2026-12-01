const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The workspace packages are linked into node_modules by npm (Windows
// junctions). When Metro's file map does not see through a junction, every
// `@doctoli/*` import fails to resolve. Point those packages at their source
// directly: `extraNodeModules` is only consulted when the normal lookup fails.
const root = path.resolve(__dirname, '../..');
const WORKSPACE_PACKAGES = {
  '@doctoli/domain': path.join(root, 'packages/domain'),
  '@doctoli/api-client': path.join(root, 'packages/api-client'),
};
config.watchFolders = [...new Set([...(config.watchFolders ?? []), path.join(root, 'packages')])];
config.resolver.extraNodeModules = { ...config.resolver.extraNodeModules, ...WORKSPACE_PACKAGES };

module.exports = config;
