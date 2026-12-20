// Copies Strudel's browser bundle from node_modules into vendor/strudel, so the site works
// without npm (on GitHub Pages, or when you just run "npm start").
// To update Strudel: change the @strudel/web version in package.json, then run
//   npm install
//   npm run update-strudel
const fs = require('fs');
const path = require('path');

const from = path.join(__dirname, '..', 'node_modules', '@strudel', 'web');
const to = path.join(__dirname, '..', 'vendor', 'strudel');
if (!fs.existsSync(from)) {
  console.error('Run "npm install" first.');
  process.exit(1);
}
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(path.join(to, 'assets'), { recursive: true });
fs.copyFileSync(path.join(from, 'dist', 'index.js'), path.join(to, 'index.js'));
for (const f of fs.readdirSync(path.join(from, 'dist', 'assets'))) {
  fs.copyFileSync(path.join(from, 'dist', 'assets', f), path.join(to, 'assets', f));
}
fs.copyFileSync(path.join(from, 'LICENSE'), path.join(to, 'LICENSE'));
const version = require(path.join(from, 'package.json')).version;
fs.writeFileSync(path.join(to, 'VERSION'), `@strudel/web ${version}\n`);
console.log(`Copied @strudel/web ${version} into vendor/strudel`);
