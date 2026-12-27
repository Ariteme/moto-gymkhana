'use client'

import { useLang } from '@/lib/LangContext'
import { i18n } from '@/lib/i18n'
import { PageShell } from '@/app/components/ui'

const CONTENT = {
  en: [
    ['What we store', 'Your email, name and picture address from Google, the name you choose for the site, your bike, and the runs you submit: map, time, date and video link.'],
    ['What others see', 'Your site name, bike and approved runs. Your email and Google name are seen only by you and the site admins. Runs waiting for review are seen only by you and the admins.'],
    ['Why', 'Sign-in shows who submitted a run, so nobody can add results under your name. We send no mailings and sell nothing.'],
    ['Where', 'Sign-in and data are handled by Supabase, the site is hosted by Vercel, and sign-in goes through Google.'],
    ['How to delete', 'You can delete a run that is not approved yet on your profile page. To delete your account or approved runs, write to an admin in the community group; the links are at the bottom of the home page.'],
  ],
  ru: [
    ['Что мы храним', 'Email, имя и адрес аватара из Google, имя, которое ты выбрал для сайта, мотоцикл и отправленные заезды: карту, время, дату и ссылку на видео.'],
    ['Что видят другие', 'Имя на сайте, мотоцикл и одобренные заезды. Email и имя из Google видишь только ты и админы сайта. Заезды на проверке тоже видите только вы.'],
    ['Зачем', 'Вход показывает, кто отправил заезд, поэтому никто не добавит результат под твоим именем. Рассылок нет, данные не продаём.'],
    ['Где', 'Вход и данные обслуживает Supabase, сайт размещён на Vercel, сам вход идёт через Google.'],
    ['Как удалить', 'Ещё не одобренный заезд можно удалить в профиле. Чтобы удалить аккаунт или одобренные заезды, напиши админу в группе сообщества: ссылки внизу главной страницы.'],
  ],
}

export default function Privacy() {
  const { lang } = useLang()
  return (
    <PageShell title={i18n[lang].privacy_link}>
      {CONTENT[lang].map(([title, text]) => (
        <section key={title} style={{ marginBottom: 24 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 17 }}>{title}</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>{text}</p>
        </section>
      ))}
    </PageShell>
  )
}
