// Training times, spots and rules of the Hadera and Petah Tikva group,
// from the group's own post. Update both languages together.
export const INSTAGRAM_URL = 'https://www.instagram.com/gymkhana_hadera/'

export const SPOTS = [
  { url: 'https://waze.com/ul/hsvbbd1mrv', en: 'Hadera (North)', ru: 'Хадера (Север)' },
  { url: 'https://waze.com/ul/hsv8zdj1qj', en: 'Even Yehuda (Sharon)', ru: 'Эвен-Йехуда (Шарон)' },
  { url: 'https://waze.com/ul/hsv8y9kq53', en: 'Petah Tikva (Center)', ru: 'Петах-Тиква (Центр)' },
]

export const CLUB_INFO = {
  en: {
    title: 'Hadera and Petah Tikva',
    intro: 'We train, improve and ride together. Beginners are welcome!',
    schedule: [
      { day: 'Friday', time: '14:00 – 19:00', place: 'Hadera / Netanya' },
      { day: 'Saturday', time: '10:00 – 13:00', place: 'Hadera / Netanya' },
      { day: 'Saturday', time: '7:00 – 10:00', place: 'Petah Tikva, stadium', note: 'A small lot where we work on the basics. The best start for beginners.' },
    ],
    changes: 'Times and places change. See the chat for this week’s spot.',
    spotsTitle: 'Our spots',
    spotsOther: 'Other places, including trips: by arrangement',
    rulesTitle: 'Rules and safety',
    rules: [
      { title: 'Important', items: [
        'Moto gymkhana is not officially recognised as a sport in Israel',
        'The lots are not ours and there is no insurance',
        'Everyone rides at their own risk and is responsible for themselves',
        'We are not a school and give no courses. When we feel like it, we share tips and advice, but we promise nothing and demand nothing',
      ] },
      { title: 'On the lot', items: [
        'Protective gear is recommended, and required for timed runs',
        'Crash bars or sliders are a good idea',
        'No stunts, tricks, reckless riding or high speed, especially near people and cars. Do not put yourself or others at unnecessary risk. Take care of other people’s property and cars',
        'Walk the course before riding it, and walk it several times before a timed run to remember it better',
        'Keep your distance. Where paths cross, give way early to the rider ahead',
        '“Square”, “circle”, “rotations”, “figure eights” and similar elements: stop before entering, let the rider inside finish, and enter only once the element is clear',
        'Knocked a cone over? Do not brake on the course: pull aside, park the bike, and only then put the cone back',
        'Bring water, a snack (take your rubbish with you) and a good mood 😊',
      ] },
      { title: 'In the chat', items: [
        'Preferably training and competitions',
        'Respect for everyone: no toxicity, insults or uninvited harsh criticism',
      ] },
    ],
  },
  ru: {
    title: 'Хадера и Петах-Тиква',
    intro: 'Тренируемся, растём, катаемся вместе. Новичкам рады!',
    schedule: [
      { day: 'Пятница', time: '14:00 – 19:00', place: 'Хадера / Нетания' },
      { day: 'Суббота', time: '10:00 – 13:00', place: 'Хадера / Нетания' },
      { day: 'Суббота', time: '7:00 – 10:00', place: 'Петах-Тиква, стадион', note: 'Небольшой миграш, работаем над основами, лучший старт для новичков.' },
    ],
    changes: 'Время и места меняются. Точку на эту неделю смотрите в чате.',
    spotsTitle: 'Наши точки',
    spotsOther: 'Остальное, включая поездки: по договорённости',
    rulesTitle: 'Правила и безопасность',
    rules: [
      { title: 'Важно', items: [
        'Мотоджимхана в Израиле официально не признана видом спорта',
        'Площадки не наши, страховки нет',
        'Все катаются на свой страх и риск и отвечают за себя сами',
        'Мы не школа и не курсы. Когда есть настроение, подскажем и посоветуем, но ничего не обещаем и не требуем',
      ] },
      { title: 'На площадке', items: [
        'Защитная экипировка рекомендуется, в заездах на время обязательна',
        'Желательно поставить дуги или слайдеры',
        'Никаких стантов, трюков, лихачества и высокой скорости, особенно рядом с людьми и машинами. Не подвергайте себя и других лишнему риску. Берегите чужое имущество и машины',
        'Перед проездом трассы пройдите её пешком, перед заездом на время пройдите её несколько раз, чтобы легче запомнить',
        'Держите дистанцию. Там, где траектории пересекаются, заранее уступайте тому, кто впереди',
        '«Квадрат», «круг», «вращения», «восьмёрки» и похожие элементы: остановитесь перед въездом и пропустите того, кто внутри, только после освобождения элемента заезжайте на него',
        'Сбили конус? Не тормозите на трассе: отъедите в сторону, оставьте мотоцикл и только потом ставьте конус',
        'Возьмите воду и перекус (мусор уносим с собой) и хорошее настроение 😊',
      ] },
      { title: 'В чате', items: [
        'Желательно обсуждать тренировки и соревнования',
        'Уважение ко всем: без токсичности, оскорблений и непрошеной жёсткой критики',
      ] },
    ],
  },
}
