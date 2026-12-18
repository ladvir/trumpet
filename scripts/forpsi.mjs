import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, sep } from 'node:path';

const root = 'site-build';
const publish = process.argv[2] === '--publish';
const last = ['app/index.html', 'app/sw.js', 'index.html'];
const required = [...last, 'trumpet.css', 'ladicka.png', 'app/manifest.webmanifest',
  'icons/trumpet-180.png', 'icons/trumpet-192.png', 'icons/trumpet-512.png'];
const files = [];
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (entry.isDirectory()) continue;
  const path = join(entry.parentPath, entry.name).split(sep).slice(1).join('/');
  if (!entry.isFile() || !(required.includes(path) ||
    /^_expo\/static\/js\/web\/[\w.-]+\.js$/.test(path) ||
    /^assets\/[\w@./-]+\.ttf$/.test(path))) throw Error(`Neočekávaný soubor: ${path}`);
  files.push(path);
}
if (!required.every(file => files.includes(file)) || !files.some(file => file.endsWith('.js') && file.startsWith('_expo/'))
  || !files.some(file => file.endsWith('.ttf'))) throw Error('Neúplný web. Spusťte npm run build:web.');

const { FORPSI_FTP_HOST: host, FORPSI_FTP_USER: user, FORPSI_FTP_PASSWORD: password, FORPSI_FTP_DIR: dir } = process.env;
if (publish) {
  if (!host || !/^[a-z0-9.-]+$/i.test(host) || !user || user.includes(':') || !password ||
    /[\r\n\0]/.test(user + password)) throw Error('Chybné nebo chybějící přihlašovací údaje FORPSI.');
  if (!dir || !dir.split('/').every(part => /^[a-z0-9_-][a-z0-9_.-]*$/i.test(part))) {
    throw Error('FORPSI_FTP_DIR musí být neprázdná relativní cesta od přihlášení, bez krajních lomítek.');
  }
}

// Publish dependencies first and the new worker only after its entire offline set exists.
files.sort((a, b) => last.indexOf(a) - last.indexOf(b));
for (const path of files) {
  console.log(`${publish ? 'FTPS' : 'Kontrola'}: ${path}`);
  if (!publish) continue;
  const credentials = `${user}:${password}`.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
  // ftp:// + --ssl-reqd requests explicit TLS on port 21 for control and data channels.
  execFileSync('curl', ['--disable', '--silent', '--show-error', '--fail', '--ssl-reqd', '--tlsv1.2',
    '--connect-timeout', '20', '--max-time', '180', '--ftp-create-dirs', '--globoff',
    '--config', '-', '--upload-file', join(root, path), `ftp://${host}:21/${dir}/${path}`],
  { input: `user = "${credentials}"\n`, stdio: ['pipe', 'inherit', 'inherit'] });
}
