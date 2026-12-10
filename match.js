const fold = (s) => s.replace(/[\s\S]/g, (c) => {
  const l = c.toLowerCase();
  return l.length === 1 ? l : c;
});

const isWordChar = (c) => /[\p{L}\p{N}]/u.test(c);

function scoreToken(token, text, lower) {
  let best = null;
  for (let start = lower.indexOf(token[0]); start !== -1; start = lower.indexOf(token[0], start + 1)) {
    const at = [start];
    for (let k = 1, i = start; k < token.length; k++) {
      i = lower.indexOf(token[k], i + 1);
      if (i === -1) return best;
      at.push(i);
    }
    let score = 0;
    at.forEach((i, j) => {
      score += 1;
      if (j > 0 && i === at[j - 1] + 1) score += 5;
      if (i === 0 || !isWordChar(text[i - 1])) score += 3;
    });
    score -= 0.5 * (at[at.length - 1] - at[0] + 1 - at.length);
    if (!best || score > best.score) best = { score, at };
  }
  return best;
}

export function score(query, text) {
  const tokens = fold(query).split(/\s+/).filter(Boolean);
  const lower = fold(text);
  let total = 0;
  const at = new Set();
  for (const token of tokens) {
    const hit = scoreToken(token, text, lower);
    if (!hit) return null;
    total += hit.score;
    hit.at.forEach((i) => at.add(i));
  }
  return { score: total, at: [...at].sort((a, b) => a - b) };
}

export function rank(rows, query) {
  return rows
    .map((row) => ({ row, hit: score(query, row.text) }))
    .filter((m) => m.hit)
    .sort((a, b) => b.hit.score - a.hit.score)
    .map(({ row, hit }) => ({ row, at: hit.at }));
}
