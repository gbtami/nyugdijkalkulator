// Paste into the console of an authenticated, manually opened NJT law page.
// Open the date selector first. No network requests are made by this snippet.
(() => {
    const law = location.pathname.match(/^\/jogszabaly\/(\d{4}-\d+-\d+-\d+)(?:\.\d+)?\/?$/)?.[1];
    if (location.origin !== 'https://njt.jog.gov.hu' || !law) {
        throw new Error('Open an NJT legislation page first.');
    }
    const pattern = /^(\d{4})\.\s*(\d{2})\.\s*(\d{2})\.\s*[–—-]\s*(?:(\d{4})\.\s*(\d{2})\.\s*(\d{2})\.|Nem ismert)?$/;
    const versions = new Map();
    for (const el of document.querySelectorAll('a[data-version]')) {
        const version = Number(el.dataset.version);
        if (el.dataset.version === '0') continue; // Közlönyállapot is not a validity interval.
        const interval = el.textContent.trim();
        if (!Number.isSafeInteger(version) || version < 1) {
            throw new Error(`Invalid version: ${el.dataset.version}`);
        }
        if (interval === 'Nem ismert') {
            console.warn(`Skipping version ${version}: no known validity interval.`);
            continue;
        }
        const match = interval.match(pattern);
        if (!match) {
            throw new Error(`Unsupported selector entry: ${interval} (version ${el.dataset.version})`);
        }
        const from = match.slice(1, 4).join('-');
        const to = match[4] === undefined ? null : match.slice(4, 7).join('-');
        const entry = { version, from, to, url: `${location.origin}/jogszabaly/${law}.${version}` };
        if (versions.has(version) && JSON.stringify(versions.get(version)) !== JSON.stringify(entry)) {
            throw new Error(`Conflicting intervals for version ${version}`);
        }
        versions.set(version, entry);
    }
    if (!versions.size) throw new Error('No consolidated intervals found; open the date selector.');
    const index = { law, versions: [...versions.values()].sort((a, b) => a.from.localeCompare(b.from)) };
    const json = JSON.stringify(index, null, 2) + '\n';
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${law}-versions.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    console.info(`Exported ${index.versions.length} intervals for ${law}. Check the earliest available date.`);
    return index;
})();
