// PDF.js 6.5 constructPath adapter. Long, thin orthogonal marks are candidates;
// semantic headers and date anchors still determine the table.
import type { TextViewport } from './text-layer.js';
export interface HorizontalRule {
    y: number;
    left: number;
    right: number;
}
export interface VerticalRule {
    x: number;
    top: number;
    bottom: number;
}
export interface TableRules {
    horizontal: HorizontalRule[];
    vertical: VerticalRule[];
}
interface Operators {
    fnArray: readonly number[];
    argsArray: readonly unknown[];
}
interface OperatorCodes {
    save: number;
    restore: number;
    transform: number;
    constructPath: number;
    stroke: number;
    fill: number;
    eoFill: number;
    paintFormXObjectBegin: number;
    paintFormXObjectEnd: number;
    beginGroup: number;
    endGroup: number;
    clip: number;
    eoClip: number;
}
type Rect = { left: number; right: number; top: number; bottom: number };
type Matrix = [number, number, number, number, number, number];
const identity = (): Matrix => [1, 0, 0, 1, 0, 0];
function multiply([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix {
    return [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
}
function numbers(value: unknown): number[] | undefined {
    if (!Array.isArray(value) && !ArrayBuffer.isView(value)) return;
    if ((value as ArrayLike<number>).length > 20) return;
    const a = Array.from(value as ArrayLike<number>);
    return a.every((n) => typeof n === 'number' && Number.isFinite(n)) ? a : undefined;
}
export function tableRules(viewport: TextViewport, list: Operators, ops: OperatorCodes): TableRules {
    const empty = (): TableRules => ({ horizontal: [], vertical: [] });
    if (list.fnArray.length > 100_000 || list.fnArray.length !== list.argsArray.length) throw Error('operator-limit');
    const unit = viewport.width / 842;
    if (!Number.isFinite(unit) || unit <= 0) return empty();
    const stack: { matrix: Matrix; clip: Rect | null | undefined }[] = [];
    let matrix = identity(),
        clip: Rect | null | undefined = undefined;
    let pendingClip = false;
    const horizontal: HorizontalRule[] = [],
        vertical: VerticalRule[] = [];
    for (let i = 0; i < list.fnArray.length; i++) {
        const op = list.fnArray[i],
            args = list.argsArray[i];
        if (op === ops.save) {
            stack.push({ matrix, clip });
            continue;
        }
        if (op === ops.restore) {
            const state = stack.pop();
            if (!state) return empty();
            ({ matrix, clip } = state);
            continue;
        }
        if (op === ops.transform) {
            const m = numbers(args);
            if (m?.length !== 6) return empty();
            matrix = multiply(matrix, m as Matrix);
            continue;
        }
        // Nested forms and transparency groups can have different coordinate systems.
        // Do not use their geometry until those semantics are supported.
        if ([ops.paintFormXObjectBegin, ops.paintFormXObjectEnd, ops.beginGroup, ops.endGroup].includes(op!))
            return empty();
        if (op === ops.clip || op === ops.eoClip) {
            pendingClip = true;
            continue;
        }
        if (op !== ops.constructPath) continue;
        const clipping = pendingClip;
        pendingClip = false;
        if (clipping && !Array.isArray(args)) {
            clip = null;
            continue;
        }
        if (clip === null || !Array.isArray(args)) continue;
        const [paint, paths] = args;
        if (
            !Array.isArray(paths) ||
            paths.length !== 1 ||
            (!clipping && ![ops.stroke, ops.fill, ops.eoFill].includes(paint))
        ) {
            if (clipping) clip = null;
            continue;
        }
        const path = numbers(paths[0]);
        if (!path || path.length < 6 || path.length > 20) {
            if (clipping) clip = null;
            continue;
        }
        // PDF.js 6.5 drawing representation: 0 move, 1 line, 4 close.
        // Reject curves, multiple subpaths, and unrelated complex shapes.
        const points: number[][] = [];
        let valid = true;
        for (let j = 0; j < path.length;) {
            const cmd = path[j++];
            if (cmd === 4 && j === path.length && points.length >= 3) break;
            if (cmd !== (points.length ? 1 : 0) || j + 1 >= path.length) {
                valid = false;
                break;
            }
            const x = path[j++]!,
                y = path[j++]!;
            const [a, b, c, d, e, f] = matrix;
            points.push(viewport.convertToViewportPoint(a * x + c * y + e, b * x + d * y + f));
        }
        if (!valid || points.length < 2 || points.some((p) => p.length !== 2 || !p.every(Number.isFinite))) {
            if (clipping) clip = null;
            continue;
        }
        const xs = points.map((p) => p[0]!),
            ys = points.map((p) => p[1]!);
        let left = Math.min(...xs),
            right = Math.max(...xs),
            top = Math.min(...ys),
            bottom = Math.max(...ys);
        if (clipping) {
            // Support only an axis-aligned rectangular clip with all four corners.
            const corners = new Set(
                points.map(
                    ([x, y]) => `${x === left ? 0 : x === right ? 1 : 2}:${y === top ? 0 : y === bottom ? 1 : 2}`,
                ),
            );
            if (
                corners.size !== 4 ||
                !['0:0', '0:1', '1:0', '1:1'].every((c) => corners.has(c)) ||
                points.length < 4 ||
                points.length > 5 ||
                left >= right ||
                top >= bottom ||
                points.some((p, j) => {
                    const q = points[(j + 1) % points.length]!;
                    return p[0] !== q[0] && p[1] !== q[1];
                })
            ) {
                clip = null;
                continue;
            }
            clip = {
                left: Math.max(left, clip?.left ?? -Infinity),
                right: Math.min(right, clip?.right ?? Infinity),
                top: Math.max(top, clip?.top ?? -Infinity),
                bottom: Math.min(bottom, clip?.bottom ?? Infinity),
            };
            continue;
        }
        // Determine orientation before clipping; a clipped thick object is not a rule.
        const h = right - left >= 8 * unit && bottom - top <= 1.8 * unit;
        const v = bottom - top >= 8 * unit && right - left <= 1.8 * unit;
        if (!h && !v) continue;
        if (clip) {
            left = Math.max(left, clip.left);
            right = Math.min(right, clip.right);
            top = Math.max(top, clip.top);
            bottom = Math.min(bottom, clip.bottom);
            if (top > bottom || left > right) continue;
        }
        if (h && right - left >= 8 * unit) horizontal.push({ left, right, y: (top + bottom) / 2 });
        if (v && bottom - top >= 8 * unit) vertical.push({ x: (left + right) / 2, top, bottom });
        if (horizontal.length + vertical.length > 10_000) throw Error('operator-limit');
    }
    return stack.length ? empty() : { horizontal, vertical };
}

// Retain the horizontal-only API for callers and regression tests.
export function horizontalRules(viewport: TextViewport, list: Operators, ops: OperatorCodes): HorizontalRule[] {
    return tableRules(viewport, list, ops).horizontal;
}

type VerticalBand = { x: number; intervals: { top: number; bottom: number }[] };
/** Merge fragments of the same vertical border, without bridging large gaps. */
export function verticalBands(rules: readonly VerticalRule[], unit: number): VerticalBand[] {
    const groups: VerticalRule[][] = [];
    for (const r of [...rules].sort((a, b) => a.x - b.x)) {
        const last = groups.at(-1);
        if (last && r.x - last[0]!.x <= 1.8 * unit) last.push(r);
        else groups.push([r]);
    }
    // Bound work per text baseline even in decorative or malformed documents.
    if (groups.length > 128) return [];
    return groups.map((g) => {
        const intervals: VerticalBand['intervals'] = [];
        for (const r of [...g].sort((a, b) => a.top - b.top)) {
            const last = intervals.at(-1);
            if (last && r.top <= last.bottom + 2 * unit) last.bottom = Math.max(last.bottom, r.bottom);
            else intervals.push({ top: r.top, bottom: r.bottom });
        }
        return { x: (g[0]!.x + g.at(-1)!.x) / 2, intervals };
    });
}

/** Require a complete, unambiguous grid bracketing the semantic header anchors.
 * Extra columns to the right are not part of the core insurance grid; a
 * single independently recognised optional header can be checked separately.
 * Each selected border must cover the requested vertical extent. */
export function columnGrid(
    bands: readonly VerticalBand[],
    columns: readonly number[],
    top: number,
    bottom: number,
    unit: number,
): number[] | undefined {
    if (columns.length < 1) return;
    const active = bands
        .filter((b) => {
            // Binary search the last interval beginning at or before top.
            let lo = 0,
                hi = b.intervals.length;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                if (b.intervals[mid]!.top <= top + unit) lo = mid + 1;
                else hi = mid;
            }
            return lo > 0 && b.intervals[lo - 1]!.bottom >= bottom - unit;
        })
        .map((b) => b.x);
    const left = active.filter((x) => x < columns[0]! - unit).at(-1);
    const right = active.find((x) => x > columns.at(-1)! + unit);
    if (
        left === undefined ||
        right === undefined ||
        columns[0]! - left > 55 * unit ||
        right - columns.at(-1)! > 75 * unit
    )
        return;
    const edges = [left];
    for (let i = 1; i < columns.length; i++) {
        const gap = active.filter((x) => x > columns[i - 1]! + unit && x < columns[i]! - unit);
        if (gap.length !== 1) return;
        edges.push(gap[0]!);
    }
    edges.push(right);
    // A mark touching a semantic anchor cannot be an unambiguous cell boundary.
    if (active.some((x) => columns.some((c) => Math.abs(x - c) <= unit))) return;
    return edges;
}

/** Coalesce adjacent border segments, keeping only lines spanning the semantic columns. */
export function tableSeparators(rules: readonly HorizontalRule[], columns: readonly number[], unit: number): number[] {
    const bands: HorizontalRule[][] = [];
    for (const r of [...rules].sort((a, b) => a.y - b.y)) {
        const last = bands.at(-1);
        if (last && r.y - last[0]!.y <= 1.8 * unit) last.push(r);
        else bands.push([r]);
    }
    const result: number[] = [];
    for (const band of bands) {
        const sorted = [...band].sort((a, b) => a.left - b.left);
        let left = sorted[0]!.left,
            right = sorted[0]!.right;
        const spans = () => left <= columns[0]! && right >= columns.at(-1)!;
        let full = false;
        for (const r of sorted.slice(1)) {
            if (r.left <= right + 2 * unit) right = Math.max(right, r.right);
            else {
                if (spans()) full = true;
                left = r.left;
                right = r.right;
            }
        }
        if (full || spans()) result.push((band[0]!.y + band.at(-1)!.y) / 2);
    }
    return result;
}
