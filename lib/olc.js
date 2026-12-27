// "2026MGymfunOLC Round 5" → "OLC Round 5 · 2026"
export const olcTitle = ({ name, round, season }) => round && season ? `OLC Round ${round} · ${season}` : name
