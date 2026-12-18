import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const root = 'site-build';
const output = file => join(root, file);
const sha = data => createHash('sha256').update(data);
const html = readFileSync(output('index.html'), 'utf8');
if (!html.includes('src="/_expo/') || !html.includes('</head>')) throw Error('Neznámý formát exportu Expo.');
unlinkSync(output('metadata.json'));
mkdirSync(output('app'));
mkdirSync(output('icons'));
for (const size of [180, 192, 512]) {
  const icon = `icons/trumpet-${size}.png`;
  copyFileSync(join('web', icon), output(icon));
}
copyFileSync('web/manifest.webmanifest', output('app/manifest.webmanifest'));
writeFileSync(output('app/index.html'), html.replace('lang="en"', 'lang="cs"')
  .replace('You need to enable JavaScript to run this app.', 'Pro spuštění ladičky povolte JavaScript.')
  .replace('</head>', `
    <link rel="manifest" href="/app/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/icons/trumpet-180.png">
    <meta name="apple-mobile-web-app-title" content="Trumpet">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="theme-color" content="#006954">
    <script>
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/app/sw.js', { updateViaCache: 'none' }).catch(console.error);
      }
    </script>
  </head>`));

// Keep Expo's absolute asset URLs at the domain root. Only /app/ is controlled.
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).split(sep).slice(1).join('/'))
  .filter(file => /^(app|icons|assets|_expo)\//.test(file))
  .sort()
  .map(file => [`/${file}`, `sha256-${sha(readFileSync(output(file))).digest('base64')}`]);
const worker = readFileSync('web/sw.js', 'utf8').replace('__FILES__', JSON.stringify(files));
writeFileSync(output('app/sw.js'), worker.replace('__VERSION__', sha(worker).digest('hex').slice(0, 20)));
for (const file of ['index.html', 'ladicka.png', 'trumpet.css']) copyFileSync(join('web', file), output(file));
