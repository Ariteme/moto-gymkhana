// Parsers for westpistards-challenge.onrender.com (no public API, so we read its HTML).
// .mjs so that plain Node can import it in tests.

function text(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#0?39;|&#x27;/gi, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim()
}

// Riders type their nationality by hand: "ISRAEL", "IL", "ISRAËL", "Israélienne"…
export function isIsraeli(nationality) {
  const n = nationality.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
  return /^(il|isr|isra[ei]l\w*|израиль|ישראל)$/.test(n) || n.includes('🇮🇱')
}

// → [{ id, name, isOpen, isPermanent }], newest first
export function parseRounds(html) {
  return [...html.matchAll(/<a[^>]+href=["']?\/rounds\/(\d+)["']?[^>]*>([\s\S]*?)<\/a>([\s\S]*?)<\/li>/g)]
    .map(([, id, name, status]) => ({
      id: Number(id),
      name: text(name),
      isOpen: /ouverte|open/i.test(text(status)),
      isPermanent: /permanent/i.test(name),
    }))
}

// → { deadline, totalRiders, ilRiders }
export function parseRound(html) {
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
    .map(([, row]) => [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]))
    .filter(cells => cells.length >= 9)

  return {
    deadline: html.match(/data-deadline=["'](\d{4}-\d{2}-\d{2} \d{2}:\d{2})/)?.[1] ?? null,
    totalRiders: rows.length,
    ilRiders: rows
      .filter(cells => isIsraeli(text(cells[2])))
      .map(cells => ({
        rank: Number(text(cells[0])),
        name: text(cells[1]),
        finalTimeStr: text(cells[5]),
        pct: parseFloat(text(cells[6])) || null,
        bike: text(cells[7]),
        youtubeUrl: cells[8].match(/href=["'](https:\/\/(?:youtu\.be|(?:www\.|m\.)?youtube\.com)\/[^"'\s]+)["']/)?.[1] ?? null,
      })),
  }
}
