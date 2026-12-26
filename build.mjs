import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

await build({
  entryPoints: [path.join(rootDir, 'src', 'amplify-bridge.mjs')],
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: path.join(distDir, 'amplify-client.js'),
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});

// Keep a root copy so local static serving from repo root also works
fs.copyFileSync(
  path.join(distDir, 'amplify-client.js'),
  path.join(rootDir, 'amplify-client.js')
);

for (const file of ['index.html', 'styles.css', 'app.js']) {
  fs.copyFileSync(path.join(rootDir, file), path.join(distDir, file));
}

for (const dir of ['assets', 'assets/prizes']) {
  fs.mkdirSync(path.join(distDir, dir), { recursive: true });
  for (const file of fs.readdirSync(path.join(rootDir, dir))) {
    if (file.endsWith('.svg')) {
      fs.copyFileSync(path.join(rootDir, dir, file), path.join(distDir, dir, file));
    }
  }
}

const backendUrl = (process.env.AMPLIFY_BACKEND_URL || '').trim();
const publishableKey = (process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || '').trim();

if (backendUrl && publishableKey) {
  const configContent =
    'window.AMPLIFY_CONFIG = ' +
    JSON.stringify({ url: backendUrl, key: publishableKey }, null, 2) +
    ';\n';
  fs.writeFileSync(path.join(distDir, 'config.js'), configContent, 'utf8');
} else if (fs.existsSync(path.join(rootDir, 'config.js'))) {
  fs.copyFileSync(path.join(rootDir, 'config.js'), path.join(distDir, 'config.js'));
} else {
  fs.writeFileSync(
    path.join(distDir, 'config.js'),
    'window.AMPLIFY_CONFIG = { url: "", key: "" };\n',
    'utf8'
  );
}

console.log('Build complete: dist/ ready');
