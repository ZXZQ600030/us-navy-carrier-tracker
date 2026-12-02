import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = process.argv[2];
if (!destination) throw new Error('Usage: node scripts/build-preview.mjs <output.html>');

const read = (path) => readFileSync(join(root, path), 'utf8');
const dataUrl = (path, mime) => `data:${mime};base64,${readFileSync(join(root, path)).toString('base64')}`;
const escapeScript = (text) => text.replace(/<\/script/gi, '<\\/script');
const leafletStyles = read('assets/leaflet/leaflet.css').replace(/url\((images\/[^)]+)\)/g, (_, path) =>
  `url(${dataUrl(join('assets/leaflet', path), 'image/png')})`);
const data = Object.fromEntries(readdirSync(join(root, 'data')).filter((file) => file.endsWith('.json'))
  .map((file) => [file.slice(0, -5), JSON.parse(read(join('data', file)))]));
const leaflet = read('assets/leaflet/leaflet.js').replace(/^\/\/# sourceMappingURL=.*$/m, '');
const app = execFileSync(process.env.ESBUILD_BIN || 'esbuild', [
  'app.js', '--bundle', '--format=iife', '--target=es2022', '--legal-comments=inline'
], { cwd: root, encoding: 'utf8' });
const payload = JSON.stringify(data).replace(/</g, '\\u003c');
const script = `<script>\n{\nconst carrierPreviewData = ${payload};\n${escapeScript(leaflet)}\n${escapeScript(app)}\n}\n</script>`;
const licenses = ['assets/leaflet/LICENSE', 'assets/fflate/LICENSE', 'data/world-atlas.LICENSE']
  .map(read).join('\n').replace(/--/g, '—');
const html = read('index.html')
  .replace('./assets/anchor.svg', dataUrl('assets/anchor.svg', 'image/svg+xml'))
  .replace('./assets/citic-securities-logo.png', dataUrl('assets/citic-securities-logo.png', 'image/png'))
  .replace('<link rel="stylesheet" href="./assets/leaflet/leaflet.css">', () => `<style>\n${leafletStyles}\n</style>`)
  .replace('<link rel="stylesheet" href="./styles.css">', () => `<style>\n${read('styles.css')}\n</style>`)
  .replace('<script defer src="./assets/leaflet/leaflet.js"></script>', '')
  .replace('<script type="module" src="./app.js"></script>', '')
  .replace('</body>', () => `${script}\n<!-- Bundled asset licenses\n${licenses}\n-->\n</body>`);
writeFileSync(resolve(destination), html);
