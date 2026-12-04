import { extractRegistryLayout, type TextPage } from './registry-layout.js';
import { positionRegistryPage } from './text-layer.js';
import { reviewRegistry, type RegistryReview } from './annual-review.js';
import { validStart } from '../form-data.js';

// Experimental local-only text reader. No rendering, links, annotations, actions,
// URL input, CMap/font URLs or persistence. Static modules ship in dist/vendor.
export async function readPdfReview(file: File, start: string, signal: AbortSignal): Promise<RegistryReview> {
    if (!validStart(start) || file.size < 5 || file.size > 20 * 1024 * 1024) throw Error('unsupported-input');
    signal.throwIfAborted();
    const moduleUrl = new URL('./vendor/pdf.min.mjs', import.meta.url).href;
    const pdfjs: typeof import('pdfjs-dist') = await import(moduleUrl);
    signal.throwIfAborted();
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
    const data = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    if (String.fromCharCode(...data.subarray(0, 5)) !== '%PDF-') throw Error('unsupported-input');
    const task = pdfjs.getDocument({
        data,
        verbosity: 0,
        disableFontFace: true,
        useSystemFonts: false,
        useWorkerFetch: false,
        useWasm: false,
        enableXfa: false,
        stopAtErrors: true,
        isOffscreenCanvasSupported: false,
        isImageDecoderSupported: false,
    });
    let destroying: Promise<void> | undefined;
    const destroy = () => (destroying ??= task.destroy());
    const stop = () => {
        void destroy().catch(() => {});
    };
    signal.addEventListener('abort', stop, { once: true });
    task.onPassword = stop;
    const timer = setTimeout(stop, 30_000);
    try {
        if (signal.aborted) throw Error('cancelled');
        const pdf = await task.promise;
        if (pdf.numPages > 100) throw Error('page-limit');
        const pages: TextPage[] = [];
        let count = 0;
        for (let i = 1; i <= pdf.numPages; i++) {
            signal.throwIfAborted();
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            count += content.items.length;
            if (content.items.length > 20_000 || count > 200_000) throw Error('text-limit');
            pages.push(await positionRegistryPage(page, i, pdfjs, content.items));
            page.cleanup();
        }
        signal.throwIfAborted();
        return reviewRegistry(extractRegistryLayout(pages), start);
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
        await destroy();
    }
}
