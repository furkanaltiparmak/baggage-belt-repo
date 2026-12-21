// Phrase boundaries of Japanese and Chinese text, where a line may break (used by cjkBreaks in ui.ts).

const OPEN = /[「『（(《〈“‘【]/;
const KANA = /[\p{Script=Katakana}ー]/u;

/**
 * "イスタンブールのポストカード" → ["イスタンブールの", "ポストカード"]: where a ja/zh line may break.
 * Pieces are Intl.Segmenter words, with particles, okurigana, digits and punctuation kept on their
 * word, a katakana compound kept whole (ポスト+カード), and the names in `keep` (cities) never split.
 */
export function cjkPhrases(text: string, seg: Intl.Segmenter, lang: string, keep: readonly string[] = []): string[] {
  // Offsets inside a kept name: no break there.
  const inside = new Set<number>();
  for (const name of keep) {
    if (name.length < 2) continue;
    for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1)) for (let i = at + 1; i < at + name.length; i++) inside.add(i);
  }
  const out: string[] = [];
  let pos = 0;
  for (const { segment: s, isWordLike } of seg.segment(text)) {
    const prev = out[out.length - 1];
    const glue =
      prev !== undefined &&
      (inside.has(pos) ||
        (!OPEN.test(s[0]) && // an opening bracket starts a phrase
          (!isWordLike || // punctuation and spaces stay with the word before
            OPEN.test(prev.slice(-1)) || // an opening bracket stays with the word after
            (/\d$/.test(prev) && /^[\d\p{Script=Han}]/u.test(s)) || // 25関, 3日
            /^\d/.test(s) || // 第25
            (lang === 'ja' && KANA.test(prev.slice(-1)) && KANA.test(s[0])) || // ポスト+カード
            (lang === 'ja' && /^[\p{Script=Hiragana}ー]+$/u.test(s)) || // の, を, まで, okurigana
            (lang === 'zh' && /^[的了之与和及地得着过]$/.test(s)) ||
            (lang === 'zh-Hant' && /^[的了之與和及地得著過]$/.test(s)))));
    if (glue) out[out.length - 1] = prev + s;
    else out.push(s);
    pos += s.length;
  }
  return out;
}
