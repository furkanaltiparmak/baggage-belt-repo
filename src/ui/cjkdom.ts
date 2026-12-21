// Line breaks between phrases in Japanese and Chinese screens (the DOM half of cjk.ts).
import { cjkPhrases, hasDictionary } from './cjk.ts';
import { CITIES, DESTINATIONS, LANG } from './i18n.ts';

/**
 * Japanese and Chinese have no spaces, and Safari cannot find phrase boundaries itself (no
 * `word-break: auto-phrase`), so "イスタンブールのポストカード" could break inside ポストカード. Here
 * the text of each element matching `sel` is cut into phrases (Intl.Segmenter words, with particles,
 * okurigana, digits and punctuation kept on their word), a <wbr> goes between them, and `.cjk`
 * (keep-all) lets a line break only there. Android's auto-phrase still applies on top. Other
 * languages: nothing.
 */
const dictOf: Record<string, boolean> = {};

export function cjkBreaks(root: ParentNode, sel: string) {
  if ((LANG !== 'ja' && LANG !== 'zh' && LANG !== 'zh-Hant') || typeof Intl.Segmenter !== 'function') return;
  const seg = new Intl.Segmenter(LANG, { granularity: 'word' });
  // No dictionary (Android's WebView): Chinese keeps the browser's own breaking between characters; Japanese gets
  // .cjk without <wbr>, so Chrome's auto-phrase (its own phrase model) finds the breaks.
  const dict = (dictOf[LANG] ??= hasDictionary(seg, LANG));
  if (!dict && LANG !== 'ja') return;
  const keep = [...CITIES, ...DESTINATIONS]; // city names never split across lines
  const els = root instanceof HTMLElement && root.matches(sel) ? [root] : [...root.querySelectorAll<HTMLElement>(sel)];
  for (const el of els) {
    // Done once per text: a <wbr> leaves textContent as it was; new text (textContent = …) is cut again.
    if (el.dataset.cjk === el.textContent) continue;
    el.dataset.cjk = el.textContent ?? '';
    el.classList.add('cjk');
    if (!dict) continue;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts: Text[] = [];
    while (walk.nextNode()) texts.push(walk.currentNode as Text);
    for (const node of texts) {
      const parts = cjkPhrases(node.data, seg, LANG, keep);
      if (parts.length < 2) continue;
      const frag = document.createDocumentFragment();
      parts.forEach((p, i) => {
        if (i) frag.append(document.createElement('wbr'));
        frag.append(p);
      });
      node.replaceWith(frag);
    }
  }
}

/** Running text that may wrap: paragraphs (hints, intros, notices) and the tip boxes. */
const PROSE = 'p, .tip b, .tip span';

/**
 * Every paragraph that appears or gets new text later, on any screen or sheet, gets its phrase breaks
 * (B-14: "ポ / ストカード" in the Bags intro, "クル / マ" in a tip). Started once at boot; in other
 * languages cjkBreaks does nothing.
 */
export function watchCjk() {
  if (typeof MutationObserver !== 'function') return;
  const run = (n: Node) => {
    const el = n instanceof HTMLElement ? n : n.parentElement;
    if (!el) return;
    const host = el.closest<HTMLElement>(PROSE);
    if (host) cjkBreaks(host, PROSE);
    else if (n instanceof HTMLElement) cjkBreaks(n, PROSE);
  };
  new MutationObserver((recs) => {
    if (LANG !== 'ja' && LANG !== 'zh' && LANG !== 'zh-Hant') return;
    for (const r of recs) {
      run(r.target);
      r.addedNodes.forEach(run);
    }
  }).observe(document.body, { childList: true, subtree: true });
  cjkBreaks(document.body, PROSE);
}
