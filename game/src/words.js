// The lexicon: the game's dictionary, two data files loaded from game/ at boot — no
// network. words.txt is the full lexicon (a cleaned public word list, one word a line);
// common.txt is its everyday subset (a word-frequency list), which the hints and the
// screenshot paths prefer, so the game always suggests words a player knows.
//
// The lookup is by anagram signature: a word's letters sorted. A legal climb from the
// current word is any word whose signature is the current signature plus one letter, so
// growth is 26 map lookups, never a scan of the whole lexicon.
import { LEXICON_PATH } from './config.js';

export const COMMON_PATH = './common.txt';

/** The anagram signature of a word: its letters sorted (ART and RAT share 'art'). */
export function sortedSignature(word) {
  return word.split('').sort().join('');
}

/** The letter counts of a word, as a 26-number array (a = 0). */
export function letterCounts(word) {
  const counts = new Array(26).fill(0);
  for (let index = 0; index < word.length; index += 1) {
    const code = word.charCodeAt(index) - 97;
    if (code >= 0 && code < 26) counts[code] += 1;
  }
  return counts;
}

/** True when `whole` holds at least the letters of `part` (same letter, same count or more). */
export function containsAll(wholeCounts, partCounts) {
  for (let index = 0; index < 26; index += 1) {
    if (wholeCounts[index] < partCounts[index]) return false;
  }
  return true;
}

async function loadWordFile(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`lexicon did not load (${response.status})`);
  const text = await response.text();
  return text.split('\n').map((line) => line.trim()).filter((line) => line.length > 0);
}

export async function loadLexicon() {
  const [words, common] = await Promise.all([loadWordFile(LEXICON_PATH), loadWordFile(COMMON_PATH)]);
  const set = new Set(words);
  const commonSet = new Set(common);
  const bySignature = new Map();
  for (const word of words) {
    const signature = sortedSignature(word);
    if (!bySignature.has(signature)) bySignature.set(signature, []);
    bySignature.get(signature).push(word);
  }
  return {
    words,
    set,
    commonSet,
    bySignature,
    size: words.length,
    commonSize: common.length,
    isWord(word) { return set.has(word); },
    isCommon(word) { return commonSet.has(word); },
    /** Every word whose letters are `current` plus exactly one more letter. */
    growthCandidates(current) {
      const found = [];
      for (let code = 97; code <= 122; code += 1) {
        const signature = sortedSignature(current + String.fromCharCode(code));
        const group = bySignature.get(signature);
        if (group) found.push(...group);
      }
      return found;
    },
  };
}
