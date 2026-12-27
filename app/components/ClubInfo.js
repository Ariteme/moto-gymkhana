import { Fragment } from 'react'
import { CLUB_INFO, INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/clubInfo'
import { FacebookLogo, InstagramLogo, WhatsAppLogo } from '@/app/components/BrandLogos'

const CARD = '#101821', BORDER = '#1a2840', GREEN = '#00ff99', TEXT = '#dce8f4', MUTED = '#7a90a8'
const heading = { fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: 'uppercase' }
const card = { background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12 }
const threeColumns = { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }
const button = {
  ...card, borderRadius: 10, padding: '9px 4px', textAlign: 'center', textDecoration: 'none',
  color: TEXT, fontSize: 13, fontWeight: 600, lineHeight: 1.3,
}
const COMMUNITY = [
  { label: 'WhatsApp', Logo: WhatsAppLogo, url: WHATSAPP_URL },
  { label: 'Instagram', Logo: InstagramLogo, url: INSTAGRAM_URL },
  { label: 'Facebook', Logo: FacebookLogo, url: 'https://www.facebook.com/groups/1413998699183513/?ref=share&mibextid=NSMWBT' },
]

function LinkButton({ url, style, children }) {
  return <a href={url} target="_blank" rel="noopener noreferrer" style={{ ...button, ...style }}>{children}</a>
}

// Footer of the home page: training times, spots, rules and community links
export default function ClubInfo({ lang }) {
  const info = CLUB_INFO[lang]
  return (
    <div style={{ color: TEXT, fontSize: 13, lineHeight: 1.4, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={heading}>{info.scheduleTitle}</div>

      <div style={{ ...card, padding: '4px 14px' }}>
        {info.schedule.map((s, i) => (
          <div key={s.place} style={{
            display: 'grid', gridTemplateColumns: '122px minmax(80px, 1fr) auto', columnGap: 8, alignItems: 'center',
            padding: '9px 0', borderTop: i ? `1px solid ${BORDER}` : 'none',
          }}>
            <div style={{ display: 'grid', gridTemplateColumns: '24px 90px', columnGap: 8, rowGap: 6 }}>
              {s.times.map(([day, time]) => (
                <Fragment key={day + time}>
                  <span style={{ color: MUTED }}>{day}</span>
                  <span style={{ fontWeight: 700, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{time}</span>
                </Fragment>
              ))}
            </div>
            <span>{s.place}</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
              {s.spots.map(spot => (
                <LinkButton key={spot.url} url={spot.url} style={{ width: 98, padding: '5px 2px', borderRadius: 8, color: GREEN, background: 'rgba(0,255,153,0.06)', border: `1px solid ${GREEN}40` }}>
                  {spot[lang].name}
                  <span style={{ display: 'block', color: MUTED, fontSize: 11, fontWeight: 400 }}>{spot[lang].area} · Waze</span>
                </LinkButton>
              ))}
            </div>
            {s.note && <span style={{ gridColumn: '2 / -1', color: MUTED, fontSize: 12, marginTop: 4 }}>{s.note}</span>}
          </div>
        ))}
      </div>

      <div style={{ color: MUTED, fontSize: 12 }}>{info.changes} {info.spotsOther}</div>

      <details style={card}>
        <summary style={{ padding: '10px 14px', cursor: 'pointer', fontWeight: 600 }}>{info.rulesTitle}</summary>
        <div style={{ padding: '0 14px 10px' }}>
          {info.rules.map(group => (
            <div key={group.title} style={{ marginTop: 8 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{group.title}</div>
              <ul style={{ margin: 0, paddingLeft: 16, listStyle: 'disc', color: '#aebdcd' }}>
                {group.items.map(item => <li key={item} style={{ marginBottom: 4 }}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </details>

      <div style={{ ...heading, marginTop: 10 }}>{info.communityTitle}</div>
      <div style={threeColumns}>
        {COMMUNITY.map(({ label, Logo, url }) => (
          <LinkButton key={label} url={url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
            <Logo />{label}
          </LinkButton>
        ))}
      </div>
    </div>
  )
}
