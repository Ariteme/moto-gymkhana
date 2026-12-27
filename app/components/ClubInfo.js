import { CLUB_INFO, SPOTS } from '@/lib/clubInfo'

const CARD = '#101821', BORDER = '#1a2840', GREEN = '#00ff99', TEXT = '#dce8f4', MUTED = '#7a90a8'
const heading = { fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }

// Training times, spots and rules for the footer of the home page
export default function ClubInfo({ lang }) {
  const info = CLUB_INFO[lang]
  return (
    <div style={{ maxWidth: 460, margin: '0 auto 24px', textAlign: 'left', color: TEXT, fontSize: 14, lineHeight: 1.45 }}>
      <div style={{ textAlign: 'center', marginBottom: 18 }}>
        <div style={{ fontWeight: 800, fontSize: 17 }}>{info.title}</div>
        <div style={{ color: MUTED, fontSize: 13, marginTop: 4 }}>{info.intro}</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {info.schedule.map(s => (
          <div key={s.day + s.time} style={{ display: 'flex', gap: 14 }}>
            <div style={{ width: 104, flexShrink: 0 }}>
              <div style={{ color: MUTED, fontSize: 12 }}>{s.day}</div>
              <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{s.time}</div>
            </div>
            <div style={{ alignSelf: s.note ? 'flex-start' : 'flex-end' }}>
              <div style={{ paddingTop: s.note ? 17 : 0 }}>{s.place}</div>
              {s.note && <div style={{ color: MUTED, fontSize: 12 }}>{s.note}</div>}
            </div>
          </div>
        ))}
      </div>
      <div style={{ color: '#ffc947', fontSize: 13, margin: '12px 0 22px' }}>⚠️ {info.changes}</div>

      <div style={heading}>{info.spotsTitle}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {SPOTS.map(s => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" style={{
            padding: '9px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600, textDecoration: 'none',
            color: GREEN, background: 'rgba(0,255,153,0.08)', border: `1px solid ${GREEN}40`,
          }}>📍 {s[lang]}</a>
        ))}
      </div>
      <div style={{ color: MUTED, fontSize: 12, margin: '8px 0 20px' }}>{info.spotsOther}</div>

      <details style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12 }}>
        <summary style={{ padding: '12px 14px', cursor: 'pointer', fontWeight: 700 }}>🛡️ {info.rulesTitle}</summary>
        <div style={{ padding: '4px 14px 14px' }}>
          {info.rules.map(group => (
            <div key={group.title} style={{ marginTop: 12 }}>
              <div style={{ ...heading, marginBottom: 6 }}>{group.title}</div>
              <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', fontSize: 13 }}>
                {group.items.map(item => <li key={item} style={{ marginBottom: 6 }}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
