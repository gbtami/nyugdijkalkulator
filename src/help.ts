import { helpTopics, type HelpKey } from './help-content.js';

let nextId = 0;
/** All content is bundled static text. One native dialog for all help buttons. */
export function helpButton(key: HelpKey): HTMLSpanElement {
    const topic = helpTopics[key];
    const wrap = document.createElement('span');
    wrap.className = 'help-wrap';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'help-button';
    button.dataset.help = key;
    button.textContent = '?';
    button.setAttribute('aria-label', `Súgó: ${topic.title}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', 'help-dialog');
    // A unique, permanently available description for assistive technology.
    const description = document.createElement('span');
    description.className = 'visually-hidden';
    description.textContent = topic.short;
    description.id = `help-tip-${++nextId}`;
    button.setAttribute('aria-describedby', description.id);
    wrap.append(button, description);
    return wrap;
}
export function installHelp() {
    for (const slot of document.querySelectorAll<HTMLElement>('[data-help-slot]')) {
        const key = slot.dataset.helpSlot;
        if (key && Object.hasOwn(helpTopics, key)) slot.replaceWith(helpButton(key as HelpKey));
    }
    const dialog = document.querySelector<HTMLDialogElement>('#help-dialog')!;
    const title = document.querySelector<HTMLElement>('#help-title')!;
    const body = document.querySelector<HTMLElement>('#help-body')!;
    const source = document.querySelector<HTMLElement>('#help-source')!;
    const close = document.querySelector<HTMLButtonElement>('#help-close')!;
    // Portal outside scrollable tables, so sticky headings cannot clip the tooltip.
    const tooltip = document.createElement('div');
    tooltip.className = 'help-tooltip';
    tooltip.hidden = true;
    tooltip.setAttribute('aria-hidden', 'true'); // description already attached to button
    document.body.append(tooltip);
    let trigger: HTMLButtonElement | null = null;
    let active: HTMLButtonElement | null = null;
    function hideTip() {
        tooltip.hidden = true;
        active = null;
    }
    function positionTip() {
        if (!active?.isConnected || dialog.open) {
            hideTip();
            return;
        }
        const rect = active.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) {
            hideTip();
            return;
        }
        const width = tooltip.offsetWidth,
            height = tooltip.offsetHeight;
        // Only viewport geometry is assigned; styles and content remain local.
        tooltip.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - width - 8))}px`;
        tooltip.style.top = `${rect.bottom + height + 8 <= innerHeight ? rect.bottom : Math.max(8, rect.top - height)}px`;
    }
    function getButton(target: EventTarget | null) {
        return target instanceof Element ? target.closest<HTMLButtonElement>('button[data-help]') : null;
    }
    function showTip(button: HTMLButtonElement) {
        const key = button.dataset.help;
        if (dialog.open || !key || !Object.hasOwn(helpTopics, key)) return;
        active = button;
        tooltip.textContent = helpTopics[key as HelpKey].short;
        tooltip.hidden = false;
        positionTip();
    }
    document.addEventListener('pointerover', (event) => {
        const button = getButton(event.target);
        if (button && event.pointerType !== 'touch') showTip(button);
    });
    document.addEventListener('focusin', (event) => {
        const button = getButton(event.target);
        if (button) showTip(button);
    });
    document.addEventListener('pointerout', (event) => {
        if (!active || (getButton(event.target) !== active && event.target !== tooltip)) return;
        const next = event.relatedTarget;
        if (next instanceof Node && (active.contains(next) || tooltip.contains(next))) return;
        if (document.activeElement !== active) hideTip();
    });
    document.addEventListener('focusout', (event) => {
        if (active && event.target === active && !active.matches(':hover') && !tooltip.matches(':hover')) hideTip();
    });
    document.addEventListener('scroll', hideTip, true);
    window.addEventListener('resize', hideTip);
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !dialog.open) hideTip();
    });
    document.addEventListener('click', (event) => {
        const button = getButton(event.target);
        const key = button?.dataset.help;
        if (!button || !key || !Object.hasOwn(helpTopics, key) || dialog.open) return;
        const topic = helpTopics[key as HelpKey];
        hideTip();
        title.textContent = topic.title;
        body.replaceChildren(
            ...topic.paragraphs.map((text) => {
                const p = document.createElement('p');
                p.textContent = text;
                return p;
            }),
        );
        source.textContent = `Forrás: ${topic.source}`;
        trigger = button;
        dialog.showModal();
        close.focus();
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        trigger?.focus();
        trigger = null;
    });
}
