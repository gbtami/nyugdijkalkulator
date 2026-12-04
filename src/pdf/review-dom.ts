export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
}
export const number = new Intl.NumberFormat('hu-HU');
export const observedPercent = new Intl.NumberFormat('hu-HU', { style: 'percent', maximumFractionDigits: 2 });

export function button(text: string, action: () => void) {
    const b = el('button', text);
    b.type = 'button';
    b.className = 'secondary';
    b.addEventListener('click', action);
    return b;
}
