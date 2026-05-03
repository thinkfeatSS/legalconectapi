#!/bin/sh
set -e

# Patch @adminjs/nestjs to add CJS exports (Node 22 compatibility)
node -e "
const fs = require('fs');
const p = '/app/node_modules/@adminjs/nestjs/package.json';
if (fs.existsSync(p)) {
  const pkg = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!pkg.exports['.']['require']) {
    pkg.exports['.']['require'] = './build/index.js';
    pkg.exports['.']['default'] = './build/index.js';
    pkg.main = './build/index.js';
    fs.writeFileSync(p, JSON.stringify(pkg, null, 2));
    console.log('Patched @adminjs/nestjs for CJS compatibility');
  }
}
"

exec "$@"
