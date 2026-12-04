import { copyFileSync, mkdirSync } from 'node:fs';
for (const name of ['index.html', 'styles.css']) copyFileSync(name, `dist/${name}`);

// Local static PDF.js assets for the experimental review; never load from a CDN.
mkdirSync('dist/pdf/vendor', { recursive: true });
for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
    copyFileSync(`node_modules/pdfjs-dist/build/${name}`, `dist/pdf/vendor/${name}`);
copyFileSync('node_modules/pdfjs-dist/LICENSE', 'dist/pdf/vendor/LICENSE');
