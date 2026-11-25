import { copyFileSync } from 'node:fs';
for (const name of ['index.html', 'styles.css']) copyFileSync(name, `dist/${name}`);
