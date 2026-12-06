// Generates build/sw.js after `vite build`: precaches every built file so the
// app works fully offline, and versions the cache by a hash of the file list.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const root = 'build';
const skip = /\.(br|gz)$|^sw\.js$|robots\.txt$/;

function walk(dir) {
	return readdirSync(dir).flatMap((f) => {
		const p = join(dir, f);
		return statSync(p).isDirectory() ? walk(p) : [p];
	});
}

const files = walk(root)
	.map((p) => relative(root, p).split('\\').join('/'))
	.filter((p) => !skip.test(p))
	.sort();

const hash = createHash('sha1');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));
const version = hash.digest('hex').slice(0, 10);

// Pages are prerendered as `event.html` etc.; cache them under their clean URLs.
const urls = files.map((f) => '/' + (f === 'index.html' ? '' : f.replace(/\.html$/, '')));

const sw = `const CACHE = 'mb-${version}';
const URLS = ${JSON.stringify(urls)};
self.addEventListener('install', (e) => {
	e.waitUntil(caches.open(CACHE).then((c) => c.addAll(URLS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
	e.waitUntil(
		caches.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});
self.addEventListener('fetch', (e) => {
	const req = e.request;
	if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
	e.respondWith(
		caches.match(req, { ignoreSearch: true }).then((hit) => {
			if (hit) return hit;
			return fetch(req).catch(() =>
				req.mode === 'navigate' ? caches.match('/') : Response.error()
			);
		})
	);
});
`;

writeFileSync(join(root, 'sw.js'), sw);
console.log(`sw.js: ${urls.length} files precached (cache mb-${version})`);
