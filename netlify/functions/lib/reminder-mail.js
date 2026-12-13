/**
 * E-mails of the deadline reminders, in four languages: the confirmation
 * right after sign-up and the reminder itself. Sent through Resend like the
 * other client e-mails. Dates only — no advice about the case.
 */
const FROM = () => process.env.OTP_FROM_EMAIL || 'Imverica Legal Solutions <info@imverica.com>';
const SITE = 'https://imverica.com';
const PREFIX = { en: '', ru: '/ru', uk: '/ua', es: '/mx' };

const WHAT = {
  n400: { en: 'Form N-400 (citizenship)', ru: 'форма N-400 (гражданство)', uk: 'форма N-400 (громадянство)', es: 'formulario N-400 (ciudadanía)' },
  i751: { en: 'Form I-751 (removing conditions on a green card)', ru: 'форма I-751 (снятие условий с грин-карты)', uk: 'форма I-751 (зняття умов із грін-карти)', es: 'formulario I-751 (quitar condiciones de la residencia)' },
  ead: { en: 'work permit renewal (Form I-765)', ru: 'продление разрешения на работу (форма I-765)', uk: 'продовження дозволу на роботу (форма I-765)', es: 'renovación del permiso de trabajo (formulario I-765)' },
  i90: { en: 'green card renewal (Form I-90)', ru: 'продление грин-карты (форма I-90)', uk: 'продовження грін-карти (форма I-90)', es: 'renovación de la green card (formulario I-90)' },
  doc: { en: 'your expiring document (parole, TPS, advance parole or other)', ru: 'ваш документ со сроком действия (пароль, TPS, advance parole и т. п.)', uk: 'ваш документ зі строком дії (пароль, TPS, advance parole тощо)', es: 'su documento con vencimiento (parole, TPS, advance parole u otro)' }
};
const PAGE = { n400: '/n-400-citizenship-help/', i751: '/i-751-remove-conditions/', ead: '/i-765-work-permit-help/', i90: '/i-90-green-card-renewal/', doc: '/uscis-case-delay-expedite/' };

const T = {
  en: {
    confirmSubject: 'Your USCIS deadline reminder is set',
    confirm: (w, opens, kind) => kind === 'doc' ? `We will remind you 120 and 60 days before ${w} expires on ${opens}.` : `By USCIS timing rules, ${w} can be filed from ${opens}. We will e-mail you before that date and on it.`,
    remindSubject: (w) => `Reminder: ${w}`,
    remind: (w, opens, kind) => kind === 'doc' ? `${w[0].toUpperCase() + w.slice(1)} expires on ${opens}. Renewals and re-registrations take time — now is a good moment to get the paperwork ready.` : `By USCIS timing rules, ${w} can be filed from ${opens}.`,
    offer: 'Imverica prepares the documents you choose, at your direction, for a flat fee — in English, Russian, Ukrainian or Spanish. Reply to this e-mail or call +1 (916) 399-3992.',
    note: 'Dates follow USCIS published timing rules only; other requirements apply and USCIS decides every case. General information, not legal advice. Imverica is not a law firm.',
    unsub: 'Stop these reminders'
  },
  ru: {
    confirmSubject: 'Напоминание о сроке USCIS установлено',
    confirm: (w, opens, kind) => kind === 'doc' ? `Мы напомним за 120 и за 60 дней до того, как ${w} истечёт (${opens}).` : `По правилам USCIS ${w} можно подавать с ${opens}. Мы напишем вам до этой даты и в этот день.`,
    remindSubject: (w) => `Напоминание: ${w}`,
    remind: (w, opens, kind) => kind === 'doc' ? `Срок действия: ${w} истекает ${opens}. Продление и перерегистрация занимают время — сейчас хороший момент подготовить документы.` : `По правилам USCIS ${w} можно подавать с ${opens}.`,
    offer: 'Imverica готовит выбранные вами документы по вашему поручению за фиксированную цену — на русском, украинском, английском или испанском. Ответьте на это письмо или позвоните +1 (916) 399-3992.',
    note: 'Даты — только по опубликованным правилам USCIS; есть и другие требования, решение по каждому делу принимает USCIS. Общая информация, не юридическая консультация. Imverica — не юридическая фирма.',
    unsub: 'Отписаться от напоминаний'
  },
  uk: {
    confirmSubject: 'Нагадування про строк USCIS встановлено',
    confirm: (w, opens, kind) => kind === 'doc' ? `Ми нагадаємо за 120 і за 60 днів до того, як ${w} закінчиться (${opens}).` : `За правилами USCIS ${w} можна подавати з ${opens}. Ми напишемо вам до цієї дати і в цей день.`,
    remindSubject: (w) => `Нагадування: ${w}`,
    remind: (w, opens, kind) => kind === 'doc' ? `Строк дії: ${w} закінчується ${opens}. Продовження й перереєстрація потребують часу — зараз добрий момент підготувати документи.` : `За правилами USCIS ${w} можна подавати з ${opens}.`,
    offer: 'Imverica готує обрані вами документи за вашим дорученням за фіксованою ціною — українською, російською, англійською чи іспанською. Дайте відповідь на цей лист або зателефонуйте +1 (916) 399-3992.',
    note: 'Дати — лише за опублікованими правилами USCIS; є й інші вимоги, рішення в кожній справі ухвалює USCIS. Загальна інформація, не юридична консультація. Imverica — не юридична фірма.',
    unsub: 'Відписатися від нагадувань'
  },
  es: {
    confirmSubject: 'Su recordatorio de fecha de USCIS está activo',
    confirm: (w, opens, kind) => kind === 'doc' ? `Le recordaremos 120 y 60 días antes de que ${w} venza (${opens}).` : `Según las reglas de USCIS, ${w} se puede presentar a partir del ${opens}. Le escribiremos antes de esa fecha y ese mismo día.`,
    remindSubject: (w) => `Recordatorio: ${w}`,
    remind: (w, opens, kind) => kind === 'doc' ? `Vencimiento: ${w} vence el ${opens}. Las renovaciones y reinscripciones toman tiempo; es un buen momento para preparar los documentos.` : `Según las reglas de USCIS, ${w} se puede presentar a partir del ${opens}.`,
    offer: 'Imverica prepara los documentos que usted elige, bajo su dirección, por una tarifa fija — en español, inglés, ruso o ucraniano. Responda a este correo o llame al +1 (916) 399-3992.',
    note: 'Las fechas siguen solo las reglas publicadas por USCIS; hay otros requisitos y USCIS decide cada caso. Información general, no asesoría legal. Imverica no es un bufete de abogados.',
    unsub: 'Cancelar estos recordatorios'
  }
};

async function send({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [to], reply_to: 'info@imverica.com', subject, text }),
      signal: AbortSignal.timeout(8000)
    });
    return res.ok;
  } catch (err) {
    console.error('reminder mail failed:', err && err.message);
    return false;
  }
}

function body(r, lead, unsubUrl) {
  const t = T[r.lang] || T.en;
  const page = `${SITE}${PREFIX[r.lang] || ''}${PAGE[r.kind]}`;
  return [lead, '', t.offer, page, '', t.note, '', `${t.unsub}: ${unsubUrl}`].join('\n');
}

function confirmation(r, unsubUrl) {
  const t = T[r.lang] || T.en;
  const w = WHAT[r.kind][r.lang] || WHAT[r.kind].en;
  return { to: r.email, subject: t.confirmSubject, text: body(r, t.confirm(w, r.opens, r.kind), unsubUrl) };
}

function reminder(r, unsubUrl) {
  const t = T[r.lang] || T.en;
  const w = WHAT[r.kind][r.lang] || WHAT[r.kind].en;
  return { to: r.email, subject: t.remindSubject(w), text: body(r, t.remind(w, r.opens, r.kind), unsubUrl) };
}

module.exports = { send, confirmation, reminder, WHAT };
