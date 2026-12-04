import type { TextPage, TextRun } from './registry-layout.js';
import { tableRules } from './table-borders.js';
import type { PDFPageProxy } from 'pdfjs-dist';

// Structural interface keeps the pure geometry parser independent of PDF.js and its worker.
export interface PdfTextItem {
    str: string;
    transform: number[];
    width: number;
    dir?: string;
}
export interface TextViewport {
    width: number;
    convertToViewportPoint(x: number, y: number): number[];
}
export function positionTextItems(page: number, viewport: TextViewport, items: readonly unknown[]): TextPage {
    const runs: TextRun[] = [];
    for (const value of items) {
        if (!value || typeof value !== 'object' || !('str' in value)) continue; // marked content
        const item = value as PdfTextItem;
        if (typeof item.str !== 'string' || !item.str.trim()) continue;
        const [a, b, , , x, y] = item.transform;
        if (
            a === undefined ||
            b === undefined ||
            x === undefined ||
            y === undefined ||
            ![a, b, x, y, item.width].every(Number.isFinite) ||
            item.width < 0 ||
            item.dir === 'ttb'
        )
            throw Error('unsupported-text-geometry');
        const scale = Math.hypot(a, b);
        if (!scale) throw Error('unsupported-text-geometry');
        const [left, baseline] = viewport.convertToViewportPoint(x, y);
        const [right, endY] = viewport.convertToViewportPoint(
            x + (item.width * a) / scale,
            y + (item.width * b) / scale,
        );
        if (
            left === undefined ||
            right === undefined ||
            baseline === undefined ||
            endY === undefined ||
            ![left, right, baseline, endY].every(Number.isFinite) ||
            right < left ||
            Math.abs(endY - baseline) > 1
        )
            throw Error('unsupported-text-geometry');
        runs.push({ text: item.str, x: left, y: baseline, width: right - left });
    }
    return { page, width: viewport.width, runs };
}

// Request drawing instructions for candidate headers or multiple date tokens
// (potential headerless table continuation).
// Never render the page, execute PDF actions, or inspect annotation appearances.
export async function positionRegistryPage(
    page: PDFPageProxy,
    number: number,
    pdfjs: typeof import('pdfjs-dist'),
    items: readonly unknown[],
): Promise<TextPage> {
    const viewport = page.getViewport({ scale: 1 });
    const positioned = positionTextItems(number, viewport, items);
    if (
        positioned.runs.some((r) => /\b(?:sorszám|sorsz\.)/iu.test(r.text)) ||
        positioned.runs.flatMap((r) => r.text.match(/\b\d{4}\.\d{2}\.\d{2}\.?/gu) ?? []).length >= 2
    ) {
        const list = await page.getOperatorList({ annotationMode: pdfjs.AnnotationMode.DISABLE });
        const rules = tableRules(viewport, list, pdfjs.OPS);
        positioned.horizontalRules = rules.horizontal;
        positioned.verticalRules = rules.vertical;
    }
    return positioned;
}
