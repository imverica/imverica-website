// Text of the USCIS deadline calculator page (/uscis-deadline-calculator),
// in four languages. The dates themselves come from
// src/scripts/deadline-rules.mjs (USCIS published filing windows).
import type { InfoPage, Lang } from '~/data/trustPages';

export const DEADLINE_PAGE: Record<Lang, InfoPage> = {
  en: {
    title: 'USCIS Deadline Calculator: N-400, I-751, Work Permit, Green Card | Imverica',
    description: 'Free calculator: the first day you can file N-400, the I-751 window, when to renew a work permit (I-765) or green card (I-90). Get an e-mail reminder before the date.',
    eyebrow: 'Free tool',
    heading: 'When can I file? USCIS deadline calculator',
    sub: 'Enter one date from your card or document. See the filing window USCIS publishes, and get an e-mail reminder before it opens.',
    sections: [
      { heading: 'The rules behind the dates', items: [
        'N-400 (citizenship): USCIS accepts the application up to 90 days before you reach 5 years as a permanent resident, or 3 years if you are married to and living with a U.S. citizen. This is the USCIS early-filing rule; residence, physical presence and other requirements still apply.',
        'I-751 (conditional green card): filed jointly in the 90 days before the 2-year card expires. A late I-751 needs a written explanation of why it is late.',
        'I-765 (work permit renewal): USCIS recommends filing up to 180 days before the current card expires. Renewals filed on or after October 30, 2025 no longer get an automatic extension, so a late filing can leave a gap in work authorization.',
        'I-90 (10-year green card renewal): filed when the card expires within 6 months or has expired. An earlier application may be denied.',
        'Parole (U4U and others), TPS and advance parole: dates depend on each program’s notices. Enter the expiration date and we remind you 120 and 60 days before it.'
      ] },
      { heading: 'What the calculator does not do', items: [
        'It does not decide whether you qualify. USCIS decides every case.',
        'It only uses the date you enter. Check it against your card, notice or USCIS account.',
        'Imverica prepares the forms you choose, at your direction. We do not give legal advice.'
      ] }
    ],
    foot: 'Sources: USCIS Early Filing Calculator; Form I-751, I-765 and I-90 pages and instructions on uscis.gov. General information, not legal advice. Imverica is not a law firm.',
    cta: 'Order my form'
  },
  ru: {
    title: 'Калькулятор сроков USCIS: N-400, I-751, разрешение на работу, грин-карта | Imverica',
    description: 'Бесплатный калькулятор: с какого дня можно подавать N-400, окно подачи I-751, когда продлевать разрешение на работу (I-765) и грин-карту (I-90). Напоминание на почту.',
    eyebrow: 'Бесплатный инструмент',
    heading: 'Когда можно подавать? Калькулятор сроков USCIS',
    sub: 'Введите одну дату с вашей карты или документа. Калькулятор покажет окно подачи по правилам USCIS и пришлёт напоминание на почту.',
    sections: [
      { heading: 'Правила, по которым считаются даты', items: [
        'N-400 (гражданство): USCIS принимает заявление за 90 дней до 5 лет постоянного проживания, или 3 лет, если вы в браке и живёте с гражданином США. Это правило ранней подачи USCIS; требования о проживании, физическом присутствии и другие остаются.',
        'I-751 (условная грин-карта): совместная подача в последние 90 дней до окончания срока 2-летней карты. К поданной с опозданием I-751 нужно приложить письменное объяснение причины.',
        'I-765 (продление разрешения на работу): USCIS рекомендует подавать за 180 дней до окончания срока текущей карты. С 30 октября 2025 года автоматического продления при подаче на продление больше нет, поэтому опоздание может оставить вас без права на работу.',
        'I-90 (продление 10-летней грин-карты): подаётся, когда до окончания срока карты осталось меньше 6 месяцев или срок уже истёк. Слишком раннее заявление могут отклонить.',
        'Пароль (U4U и другие), TPS и advance parole: сроки зависят от объявлений по каждой программе. Введите дату окончания, и мы напомним за 120 и за 60 дней.'
      ] },
      { heading: 'Чего калькулятор не делает', items: [
        'Не решает, подходите ли вы. Решение по каждому делу принимает USCIS.',
        'Считает только по введённой дате. Сверьте её с картой, уведомлением или аккаунтом USCIS.',
        'Imverica готовит выбранные вами формы по вашему поручению. Юридических консультаций мы не даём.'
      ] }
    ],
    foot: 'Источники: калькулятор ранней подачи USCIS; страницы и инструкции форм I-751, I-765 и I-90 на uscis.gov. Общая информация, не юридическая консультация. Imverica — не юридическая фирма.',
    cta: 'Заказать форму'
  },
  uk: {
    title: 'Калькулятор строків USCIS: N-400, I-751, дозвіл на роботу, грін-карта | Imverica',
    description: 'Безкоштовний калькулятор: з якого дня можна подавати N-400, вікно подання I-751, коли продовжувати дозвіл на роботу (I-765) і грін-карту (I-90). Нагадування на пошту.',
    eyebrow: 'Безкоштовний інструмент',
    heading: 'Коли можна подавати? Калькулятор строків USCIS',
    sub: 'Введіть одну дату з вашої картки чи документа. Калькулятор покаже вікно подання за правилами USCIS і надішле нагадування на пошту.',
    sections: [
      { heading: 'Правила, за якими рахуються дати', items: [
        'N-400 (громадянство): USCIS приймає заяву за 90 днів до 5 років постійного проживання, або 3 років, якщо ви в шлюбі й живете з громадянином США. Це правило раннього подання USCIS; вимоги щодо проживання, фізичної присутності та інші залишаються.',
        'I-751 (умовна грін-карта): спільне подання в останні 90 днів до закінчення строку 2-річної картки. До поданої із запізненням I-751 потрібно додати письмове пояснення причини.',
        'I-765 (продовження дозволу на роботу): USCIS рекомендує подавати за 180 днів до закінчення строку поточної картки. З 30 жовтня 2025 року автоматичного продовження при поданні на продовження більше немає, тому запізнення може залишити вас без права на роботу.',
        'I-90 (продовження 10-річної грін-карти): подається, коли до закінчення строку картки лишилося менше 6 місяців або строк уже минув. Надто ранню заяву можуть відхилити.',
        'Пароль (U4U та інші), TPS і advance parole: строки залежать від оголошень щодо кожної програми. Введіть дату закінчення, і ми нагадаємо за 120 і за 60 днів.'
      ] },
      { heading: 'Чого калькулятор не робить', items: [
        'Не вирішує, чи підходите ви. Рішення в кожній справі ухвалює USCIS.',
        'Рахує лише за введеною датою. Звірте її з карткою, повідомленням або акаунтом USCIS.',
        'Imverica готує обрані вами форми за вашим дорученням. Юридичних консультацій ми не надаємо.'
      ] }
    ],
    foot: 'Джерела: калькулятор раннього подання USCIS; сторінки та інструкції форм I-751, I-765 і I-90 на uscis.gov. Загальна інформація, не юридична консультація. Imverica — не юридична фірма.',
    cta: 'Замовити форму'
  },
  es: {
    title: 'Calculadora de fechas de USCIS: N-400, I-751, permiso de trabajo, green card | Imverica',
    description: 'Calculadora gratis: desde qué día puede presentar el N-400, el plazo del I-751, cuándo renovar el permiso de trabajo (I-765) o la green card (I-90). Recordatorio por correo.',
    eyebrow: 'Herramienta gratis',
    heading: '¿Cuándo puedo presentar? Calculadora de fechas de USCIS',
    sub: 'Escriba una fecha de su tarjeta o documento. Vea el plazo que publica USCIS y reciba un recordatorio por correo antes de que se abra.',
    sections: [
      { heading: 'Las reglas detrás de las fechas', items: [
        'N-400 (ciudadanía): USCIS acepta la solicitud hasta 90 días antes de cumplir 5 años como residente permanente, o 3 años si está casado y vive con un ciudadano de EE. UU. Es la regla de presentación anticipada de USCIS; los requisitos de residencia, presencia física y otros siguen aplicando.',
        'I-751 (residencia condicional): se presenta en conjunto en los 90 días antes de que venza la tarjeta de 2 años. Un I-751 tardío necesita una explicación por escrito del retraso.',
        'I-765 (renovación del permiso de trabajo): USCIS recomienda presentarla hasta 180 días antes de que venza la tarjeta actual. Las renovaciones presentadas desde el 30 de octubre de 2025 ya no tienen extensión automática, así que presentarla tarde puede dejarlo sin permiso de trabajo por un tiempo.',
        'I-90 (renovación de la green card de 10 años): se presenta cuando la tarjeta vence en 6 meses o menos, o ya venció. Una solicitud anterior puede ser negada.',
        'Parole (U4U y otros), TPS y advance parole: las fechas dependen de los avisos de cada programa. Escriba la fecha de vencimiento y le recordamos 120 y 60 días antes.'
      ] },
      { heading: 'Lo que la calculadora no hace', items: [
        'No decide si usted califica. USCIS decide cada caso.',
        'Solo usa la fecha que usted escribe. Compárela con su tarjeta, aviso o cuenta de USCIS.',
        'Imverica prepara los formularios que usted elige, bajo su dirección. No damos asesoría legal.'
      ] }
    ],
    foot: 'Fuentes: calculadora de presentación anticipada de USCIS; páginas e instrucciones de los formularios I-751, I-765 e I-90 en uscis.gov. Información general, no asesoría legal. Imverica no es un bufete de abogados.',
    cta: 'Pedir mi formulario'
  }
};

// /uscis-case-delay-expedite: what a person can do when a USCIS case is
// stuck, from USCIS Policy Manual Vol. 1, Part A, Ch. 5 (expedite criteria),
// the USCIS e-Request page and the CIS Ombudsman's DHS Form 7001 guidance.
export const EXPEDITE_PAGE: Record<Lang, InfoPage> = {
  en: {
    title: 'USCIS Case Delayed? Expedite Request, e-Request, Ombudsman | Imverica',
    description: 'Your USCIS case is stuck or urgent: how an expedite request works, the USCIS criteria, e-Requests, the CIS Ombudsman (DHS Form 7001) and congressional inquiries. We prepare the paperwork.',
    eyebrow: 'Stuck or urgent USCIS case',
    heading: 'USCIS case taking too long? Expedite requests and case inquiries',
    sub: 'For any pending USCIS application: work permit, green card, parole, TPS, travel document, citizenship. What you can ask USCIS for, in what order, and what evidence it expects.',
    sections: [
      { heading: '1. Is the case outside normal processing times?', items: [
        'USCIS posts processing times for each form and office. Once your receipt date is past the “case inquiry date”, you can send an e-Request.',
        'USCIS treats a case as actively processing if, in the last 60 days, you got a notice, answered a request for evidence or saw a status update.',
        'For forms with no posted time, USCIS asks you to wait six months before an inquiry.'
      ] },
      { heading: '2. Ask USCIS to expedite: any form, any time', items: [
        'An expedite request can be made for any pending application when there is a real urgency. USCIS decides at its discretion and expects documents.',
        'Severe financial loss to a person or company, if it is not caused by filing late or answering late (for example, a job lost because a work permit renewal is pending).',
        'Emergencies and urgent humanitarian situations: serious illness, disability, a death in the family.',
        'A clear USCIS error that urgently needs correcting, such as a wrong card that keeps someone from working.',
        'Urgent travel need (not a vacation), and government interests requested by the agency itself.',
        'Requests go through the USCIS Contact Center or your USCIS online account, with the evidence.'
      ] },
      { heading: '3. CIS Ombudsman: DHS Form 7001', items: [
        'An independent DHS office of last resort. It helps after you contacted USCIS in the last 90 days and gave it at least 60 days.',
        'The form is filled in English and needs consent from each applicant. It does not pause any USCIS deadline.'
      ] },
      { heading: '4. Your member of Congress', items: [
        'Congressional caseworkers send inquiries to USCIS for constituents. They ask for a signed privacy release form and copies of your notices.'
      ] },
      { heading: 'Parole (U4U), TPS and advance parole', items: [
        'These programs change through USCIS and Federal Register notices. Check the current notice for your program and your card’s dates.',
        'An expiring parole or work permit while a renewal is pending is one of the most common reasons people ask to expedite. Whether it qualifies is USCIS’s decision.',
        'Use the deadline calculator to get an e-mail before your document expires.'
      ] },
      { heading: 'What Imverica prepares, at your direction', items: [
        'The written expedite request in your own words, with the evidence organized and listed.',
        'Certified translations of supporting documents (employer letters, medical records, notices).',
        'The e-Request text, DHS Form 7001 and the congressional privacy release form, filled in from your answers.',
        'Any USCIS form type. Flat fee, quoted before we start.'
      ] },
      { heading: 'If the case is still stuck', text: 'If USCIS does not act after these steps or denies the expedite request, an immigration attorney can explain what legal options you have. We will refer you to one.' }
    ],
    foot: 'Sources: USCIS Policy Manual, Vol. 1, Part A, Ch. 5 (Expedite Requests); USCIS e-Request and processing times pages; CIS Ombudsman, DHS Form 7001. Imverica does not represent clients before USCIS and cannot speed up a case. General information, not legal advice. Imverica is not a law firm.',
    cta: 'Prepare my expedite request'
  },
  ru: {
    title: 'Дело в USCIS застряло? Запрос на ускорение (expedite), e-Request, омбудсмен | Imverica',
    description: 'Ваше дело в USCIS долго не рассматривают или оно срочное: как подать запрос на ускорение, критерии USCIS, e-Request, омбудсмен (DHS Form 7001) и запрос через конгрессмена. Готовим документы.',
    eyebrow: 'Задержка или срочное дело в USCIS',
    heading: 'Дело в USCIS рассматривают слишком долго? Запрос на ускорение и запрос о статусе',
    sub: 'Для любого заявления на рассмотрении в USCIS: разрешение на работу, грин-карта, пароль, TPS, travel document, гражданство. О чём можно попросить USCIS, в каком порядке и какие доказательства нужны.',
    sections: [
      { heading: '1. Вышло ли дело за обычные сроки?', items: [
        'USCIS публикует сроки рассмотрения по каждой форме и офису. Когда дата вашего receipt прошла «дату запроса» (case inquiry date), можно отправить e-Request.',
        'USCIS считает, что дело в работе, если за последние 60 дней вы получили уведомление, ответили на запрос доказательств (RFE) или увидели обновление статуса.',
        'Если для формы сроки не опубликованы, USCIS просит подождать шесть месяцев перед запросом.'
      ] },
      { heading: '2. Попросить USCIS ускорить: любая форма, в любой момент', items: [
        'Запрос на ускорение (expedite request) можно подать по любому заявлению на рассмотрении, если есть реальная срочность. USCIS решает по своему усмотрению и ждёт документов.',
        'Серьёзные финансовые потери человека или компании, если они не вызваны поздней подачей или поздним ответом (например, потеря работы из-за того, что продление разрешения на работу ещё рассматривается).',
        'Чрезвычайные и гуманитарные ситуации: тяжёлая болезнь, инвалидность, смерть в семье.',
        'Явная ошибка USCIS, которую нужно срочно исправить, например неверная карта, из-за которой человек не может работать.',
        'Срочная необходимость поездки (не отпуск), а также интересы государства по запросу самого ведомства.',
        'Запрос подаётся через контакт-центр USCIS или онлайн-аккаунт USCIS вместе с доказательствами.'
      ] },
      { heading: '3. Омбудсмен CIS: DHS Form 7001', items: [
        'Независимый офис DHS «последней инстанции». Помогает, если вы обращались в USCIS за последние 90 дней и дали ему не меньше 60 дней.',
        'Форма заполняется на английском, нужно согласие каждого заявителя. Подача не приостанавливает сроки USCIS.'
      ] },
      { heading: '4. Ваш конгрессмен', items: [
        'Сотрудники офиса конгрессмена отправляют запросы в USCIS для жителей своего округа. Они просят подписанную форму согласия (privacy release) и копии уведомлений.'
      ] },
      { heading: 'Пароль (U4U), TPS и advance parole', items: [
        'Эти программы меняются через объявления USCIS и Federal Register. Проверьте текущее объявление по своей программе и даты на своей карте.',
        'Истекающий пароль или разрешение на работу, пока продление на рассмотрении, — одна из самых частых причин запроса на ускорение. Подходит ли случай, решает USCIS.',
        'Калькулятор сроков пришлёт письмо до того, как истечёт ваш документ.'
      ] },
      { heading: 'Что готовит Imverica по вашему поручению', items: [
        'Письменный запрос на ускорение вашими словами, с доказательствами, собранными и описанными по порядку.',
        'Заверенные переводы подтверждающих документов (письма работодателя, медицинские документы, уведомления).',
        'Текст e-Request, DHS Form 7001 и форму согласия для офиса конгрессмена, заполненные по вашим ответам.',
        'Для любой формы USCIS. Фиксированная цена, согласуем до начала.'
      ] },
      { heading: 'Если дело всё равно стоит', text: 'Если после этих шагов USCIS ничего не делает или отказывает в ускорении, иммиграционный адвокат объяснит, какие у вас есть юридические варианты. Мы направим вас к адвокату.' }
    ],
    foot: 'Источники: USCIS Policy Manual, т. 1, ч. A, гл. 5 (Expedite Requests); страницы e-Request и сроков рассмотрения USCIS; омбудсмен CIS, DHS Form 7001. Imverica не представляет клиентов в USCIS и не может ускорить дело. Общая информация, не юридическая консультация. Imverica — не юридическая фирма.',
    cta: 'Подготовить запрос на ускорение'
  },
  uk: {
    title: 'Справа в USCIS застрягла? Запит на прискорення (expedite), e-Request, омбудсмен | Imverica',
    description: 'Вашу справу в USCIS довго не розглядають або вона термінова: як подати запит на прискорення, критерії USCIS, e-Request, омбудсмен (DHS Form 7001) і запит через конгресмена. Готуємо документи.',
    eyebrow: 'Затримка або термінова справа в USCIS',
    heading: 'Справу в USCIS розглядають надто довго? Запит на прискорення і запит про статус',
    sub: 'Для будь-якої заяви на розгляді в USCIS: дозвіл на роботу, грін-карта, пароль, TPS, travel document, громадянство. Про що можна попросити USCIS, у якому порядку і які докази потрібні.',
    sections: [
      { heading: '1. Чи вийшла справа за звичайні строки?', items: [
        'USCIS публікує строки розгляду для кожної форми й офісу. Коли дата вашого receipt минула «дату запиту» (case inquiry date), можна надіслати e-Request.',
        'USCIS вважає, що справа в роботі, якщо за останні 60 днів ви отримали повідомлення, відповіли на запит доказів (RFE) або побачили оновлення статусу.',
        'Якщо для форми строки не опубліковані, USCIS просить зачекати шість місяців перед запитом.'
      ] },
      { heading: '2. Попросити USCIS прискорити: будь-яка форма, будь-коли', items: [
        'Запит на прискорення (expedite request) можна подати щодо будь-якої заяви на розгляді, якщо є реальна терміновість. USCIS вирішує на власний розсуд і очікує документів.',
        'Серйозні фінансові втрати людини чи компанії, якщо їх не спричинило пізнє подання чи пізня відповідь (наприклад, втрата роботи через те, що продовження дозволу на роботу ще розглядається).',
        'Надзвичайні й гуманітарні ситуації: тяжка хвороба, інвалідність, смерть у родині.',
        'Явна помилка USCIS, яку треба терміново виправити, наприклад неправильна картка, через яку людина не може працювати.',
        'Термінова потреба поїздки (не відпустка), а також інтереси держави на запит самого відомства.',
        'Запит подається через контакт-центр USCIS або онлайн-акаунт USCIS разом із доказами.'
      ] },
      { heading: '3. Омбудсмен CIS: DHS Form 7001', items: [
        'Незалежний офіс DHS «останньої інстанції». Допомагає, якщо ви зверталися до USCIS за останні 90 днів і дали йому щонайменше 60 днів.',
        'Форма заповнюється англійською, потрібна згода кожного заявника. Подання не зупиняє строки USCIS.'
      ] },
      { heading: '4. Ваш конгресмен', items: [
        'Працівники офісу конгресмена надсилають запити до USCIS для жителів свого округу. Вони просять підписану форму згоди (privacy release) і копії повідомлень.'
      ] },
      { heading: 'Пароль (U4U), TPS і advance parole', items: [
        'Ці програми змінюються через оголошення USCIS і Federal Register. Перевірте поточне оголошення щодо своєї програми й дати на своїй картці.',
        'Пароль чи дозвіл на роботу, що закінчується, поки продовження на розгляді, — одна з найчастіших причин запиту на прискорення. Чи підходить випадок, вирішує USCIS.',
        'Калькулятор строків надішле лист до того, як закінчиться ваш документ.'
      ] },
      { heading: 'Що готує Imverica за вашим дорученням', items: [
        'Письмовий запит на прискорення вашими словами, з доказами, зібраними й описаними по порядку.',
        'Засвідчені переклади підтвердних документів (листи роботодавця, медичні документи, повідомлення).',
        'Текст e-Request, DHS Form 7001 і форму згоди для офісу конгресмена, заповнені за вашими відповідями.',
        'Для будь-якої форми USCIS. Фіксована ціна, погоджуємо до початку.'
      ] },
      { heading: 'Якщо справа все одно стоїть', text: 'Якщо після цих кроків USCIS нічого не робить або відмовляє в прискоренні, імміграційний адвокат пояснить, які у вас є юридичні варіанти. Ми направимо вас до адвоката.' }
    ],
    foot: 'Джерела: USCIS Policy Manual, т. 1, ч. A, розд. 5 (Expedite Requests); сторінки e-Request і строків розгляду USCIS; омбудсмен CIS, DHS Form 7001. Imverica не представляє клієнтів в USCIS і не може прискорити справу. Загальна інформація, не юридична консультація. Imverica — не юридична фірма.',
    cta: 'Підготувати запит на прискорення'
  },
  es: {
    title: '¿Su caso de USCIS está detenido? Solicitud de agilización (expedite), e-Request, Ombudsman | Imverica',
    description: 'Su caso de USCIS tarda demasiado o es urgente: cómo funciona una solicitud de agilización, los criterios de USCIS, e-Request, el Ombudsman (DHS Form 7001) y la consulta por medio de su congresista. Preparamos los documentos.',
    eyebrow: 'Caso de USCIS retrasado o urgente',
    heading: '¿Su caso de USCIS tarda demasiado? Solicitudes de agilización y consultas',
    sub: 'Para cualquier solicitud pendiente en USCIS: permiso de trabajo, green card, parole, TPS, documento de viaje, ciudadanía. Qué puede pedirle a USCIS, en qué orden y qué pruebas espera.',
    sections: [
      { heading: '1. ¿El caso pasó los tiempos normales de procesamiento?', items: [
        'USCIS publica los tiempos de procesamiento por formulario y oficina. Cuando su fecha de recibo pasa la “fecha de consulta” (case inquiry date), puede enviar un e-Request.',
        'USCIS considera que el caso está en trámite si en los últimos 60 días recibió un aviso, respondió a una solicitud de evidencia o vio una actualización del estado.',
        'Si el formulario no tiene tiempo publicado, USCIS pide esperar seis meses antes de consultar.'
      ] },
      { heading: '2. Pedir a USCIS que agilice: cualquier formulario, en cualquier momento', items: [
        'Se puede pedir agilización (expedite request) de cualquier solicitud pendiente cuando hay una urgencia real. USCIS decide a su discreción y espera documentos.',
        'Pérdida económica grave de una persona o empresa, si no la causó presentar o responder tarde (por ejemplo, perder el empleo porque la renovación del permiso de trabajo sigue pendiente).',
        'Emergencias y situaciones humanitarias urgentes: enfermedad grave, discapacidad, muerte en la familia.',
        'Un error claro de USCIS que hay que corregir con urgencia, como una tarjeta equivocada que impide trabajar.',
        'Necesidad urgente de viajar (no vacaciones) e intereses del gobierno pedidos por la propia agencia.',
        'La solicitud se hace por el Centro de Contacto de USCIS o su cuenta en línea de USCIS, con las pruebas.'
      ] },
      { heading: '3. Ombudsman de CIS: DHS Form 7001', items: [
        'Una oficina independiente del DHS de último recurso. Ayuda si usted contactó a USCIS en los últimos 90 días y le dio al menos 60 días.',
        'El formulario se llena en inglés y requiere el consentimiento de cada solicitante. No detiene ningún plazo de USCIS.'
      ] },
      { heading: '4. Su congresista', items: [
        'El personal de la oficina de su congresista envía consultas a USCIS para los residentes de su distrito. Piden un formulario de privacidad firmado (privacy release) y copias de sus avisos.'
      ] },
      { heading: 'Parole (U4U), TPS y advance parole', items: [
        'Estos programas cambian por avisos de USCIS y del Federal Register. Revise el aviso vigente de su programa y las fechas de su tarjeta.',
        'Un parole o permiso de trabajo que vence mientras la renovación está pendiente es una de las razones más comunes para pedir agilización. Si califica lo decide USCIS.',
        'La calculadora de fechas le envía un correo antes de que venza su documento.'
      ] },
      { heading: 'Lo que Imverica prepara, bajo su dirección', items: [
        'La solicitud de agilización por escrito con sus propias palabras, con las pruebas organizadas y enumeradas.',
        'Traducciones certificadas de los documentos de apoyo (cartas del empleador, registros médicos, avisos).',
        'El texto del e-Request, el DHS Form 7001 y el formulario de privacidad para su congresista, llenados con sus respuestas.',
        'Para cualquier formulario de USCIS. Tarifa fija, acordada antes de empezar.'
      ] },
      { heading: 'Si el caso sigue detenido', text: 'Si después de estos pasos USCIS no actúa o niega la agilización, un abogado de inmigración puede explicarle qué opciones legales tiene. Le referimos a uno.' }
    ],
    foot: 'Fuentes: USCIS Policy Manual, Vol. 1, Parte A, Cap. 5 (Expedite Requests); páginas de e-Request y tiempos de procesamiento de USCIS; Ombudsman de CIS, DHS Form 7001. Imverica no representa a clientes ante USCIS y no puede acelerar un caso. Información general, no asesoría legal. Imverica no es un bufete de abogados.',
    cta: 'Preparar mi solicitud de agilización'
  }
};

// /uscis-case-status: case status check (official USCIS Case Status API)
// and processing times (link to the official USCIS page).
export const CASE_STATUS_PAGE: Record<Lang, InfoPage> = {
  en: {
    title: 'USCIS Case Status Check and Processing Times | Imverica',
    description: 'Check your USCIS case status by receipt number, see how to read USCIS processing times, and track your case with e-mail updates in your Imverica account.',
    eyebrow: 'USCIS case status',
    heading: 'Check your USCIS case status and processing times',
    sub: 'Enter your 13-character receipt number. Track your cases in your Imverica account and get an e-mail when USCIS updates them.',
    sections: [
      { heading: 'Where to find your receipt number', items: [
        'It is on the receipt notice (Form I-797C) USCIS mailed after your filing, and in your USCIS online account: 3 letters and 10 digits, for example EAC1234567890.',
        'The letters show the office that received the case: EAC (Vermont), WAC (California), LIN (Nebraska), SRC (Texas), YSC (Potomac), MSC (National Benefits Center), IOE (filed online).'
      ] },
      { heading: 'How to read processing times', items: [
        'On the USCIS processing times page choose your form, category and office. USCIS shows how long most cases take.',
        'USCIS also shows a “receipt date for a case inquiry”. If your receipt date is earlier, you can send USCIS an e-Request about the delay.',
        'A case that is urgent can be the subject of an expedite request at any time. See our page on delays and expedite requests.'
      ] },
      { heading: 'About this check', items: [
        'The status comes from the official USCIS Case Status API. You can always check it yourself on the USCIS website too.',
        'Check only your own case, or a case of someone who agreed to it. USCIS rules forbid checking other people’s receipt numbers.',
        'We do not keep the number from this page. Numbers you add in your Imverica account are stored encrypted so we can watch for changes.',
        'Imverica is not USCIS and not a government agency. We prepare documents at your direction and do not give legal advice.'
      ] }
    ],
    foot: 'Sources: USCIS Case Status API (developer.uscis.gov); USCIS processing times (egov.uscis.gov/processing-times). Imverica is not affiliated with USCIS. Imverica is not a law firm.',
    cta: 'Track my case in my account'
  },
  ru: {
    title: 'Проверка статуса дела USCIS и сроки рассмотрения | Imverica',
    description: 'Проверьте статус дела в USCIS по номеру receipt, узнайте, как читать сроки рассмотрения USCIS, и следите за делом с уведомлениями на почту в кабинете Imverica.',
    eyebrow: 'Статус дела USCIS',
    heading: 'Статус дела в USCIS и сроки рассмотрения',
    sub: 'Введите 13-значный номер receipt. В личном кабинете Imverica можно следить за делами и получать письмо, когда USCIS их обновляет.',
    sections: [
      { heading: 'Где найти номер receipt', items: [
        'Он в уведомлении о получении (форма I-797C), которое USCIS прислал после подачи, и в вашем онлайн-аккаунте USCIS: 3 буквы и 10 цифр, например EAC1234567890.',
        'Буквы — это офис, который принял дело: EAC (Вермонт), WAC (Калифорния), LIN (Небраска), SRC (Техас), YSC (Потомак), MSC (National Benefits Center), IOE (подано онлайн).'
      ] },
      { heading: 'Как читать сроки рассмотрения', items: [
        'На странице сроков USCIS выберите форму, категорию и офис. USCIS покажет, сколько обычно рассматриваются такие дела.',
        'Там же указана «дата receipt для запроса» (case inquiry date). Если ваша дата раньше, можно отправить в USCIS запрос e-Request о задержке.',
        'Если дело срочное, запрос на ускорение можно подать в любой момент. Подробнее — на нашей странице о задержках и ускорении.'
      ] },
      { heading: 'Об этой проверке', items: [
        'Статус берётся из официального Case Status API USCIS. Его всегда можно проверить и самому на сайте USCIS.',
        'Проверяйте только своё дело или дело человека, который на это согласился. Правила USCIS запрещают проверять чужие номера.',
        'Номер с этой страницы мы не сохраняем. Номера, которые вы добавите в личном кабинете, хранятся зашифрованными, чтобы следить за изменениями.',
        'Imverica — не USCIS и не государственное ведомство. Мы готовим документы по вашему поручению и не даём юридических консультаций.'
      ] }
    ],
    foot: 'Источники: Case Status API USCIS (developer.uscis.gov); сроки рассмотрения USCIS (egov.uscis.gov/processing-times). Imverica не связана с USCIS. Imverica — не юридическая фирма.',
    cta: 'Следить за делом в кабинете'
  },
  uk: {
    title: 'Перевірка статусу справи USCIS і строки розгляду | Imverica',
    description: 'Перевірте статус справи в USCIS за номером receipt, дізнайтеся, як читати строки розгляду USCIS, і стежте за справою з повідомленнями на пошту в кабінеті Imverica.',
    eyebrow: 'Статус справи USCIS',
    heading: 'Статус справи в USCIS і строки розгляду',
    sub: 'Введіть 13-значний номер receipt. В особистому кабінеті Imverica можна стежити за справами й отримувати лист, коли USCIS їх оновлює.',
    sections: [
      { heading: 'Де знайти номер receipt', items: [
        'Він у повідомленні про отримання (форма I-797C), яке USCIS надіслав після подання, і у вашому онлайн-акаунті USCIS: 3 літери й 10 цифр, наприклад EAC1234567890.',
        'Літери — це офіс, що прийняв справу: EAC (Вермонт), WAC (Каліфорнія), LIN (Небраска), SRC (Техас), YSC (Потомак), MSC (National Benefits Center), IOE (подано онлайн).'
      ] },
      { heading: 'Як читати строки розгляду', items: [
        'На сторінці строків USCIS оберіть форму, категорію й офіс. USCIS покаже, скільки зазвичай розглядаються такі справи.',
        'Там само вказано «дату receipt для запиту» (case inquiry date). Якщо ваша дата раніша, можна надіслати до USCIS запит e-Request про затримку.',
        'Якщо справа термінова, запит на прискорення можна подати будь-коли. Докладніше — на нашій сторінці про затримки та прискорення.'
      ] },
      { heading: 'Про цю перевірку', items: [
        'Статус береться з офіційного Case Status API USCIS. Його завжди можна перевірити й самостійно на сайті USCIS.',
        'Перевіряйте лише свою справу або справу людини, яка на це погодилася. Правила USCIS забороняють перевіряти чужі номери.',
        'Номер із цієї сторінки ми не зберігаємо. Номери, які ви додасте в особистому кабінеті, зберігаються зашифрованими, щоб стежити за змінами.',
        'Imverica — не USCIS і не державне відомство. Ми готуємо документи за вашим дорученням і не надаємо юридичних консультацій.'
      ] }
    ],
    foot: 'Джерела: Case Status API USCIS (developer.uscis.gov); строки розгляду USCIS (egov.uscis.gov/processing-times). Imverica не пов’язана з USCIS. Imverica — не юридична фірма.',
    cta: 'Стежити за справою в кабінеті'
  },
  es: {
    title: 'Consultar el estado de su caso de USCIS y los tiempos de procesamiento | Imverica',
    description: 'Consulte el estado de su caso de USCIS con el número de recibo, aprenda a leer los tiempos de procesamiento y siga su caso con avisos por correo en su cuenta de Imverica.',
    eyebrow: 'Estado del caso de USCIS',
    heading: 'Estado de su caso de USCIS y tiempos de procesamiento',
    sub: 'Escriba su número de recibo de 13 caracteres. En su cuenta de Imverica puede seguir sus casos y recibir un correo cuando USCIS los actualice.',
    sections: [
      { heading: 'Dónde encontrar su número de recibo', items: [
        'Está en el aviso de recibo (Formulario I-797C) que USCIS le envió y en su cuenta en línea de USCIS: 3 letras y 10 números, por ejemplo EAC1234567890.',
        'Las letras indican la oficina que recibió el caso: EAC (Vermont), WAC (California), LIN (Nebraska), SRC (Texas), YSC (Potomac), MSC (National Benefits Center), IOE (presentado en línea).'
      ] },
      { heading: 'Cómo leer los tiempos de procesamiento', items: [
        'En la página de tiempos de USCIS elija su formulario, categoría y oficina. USCIS muestra cuánto tardan la mayoría de los casos.',
        'También muestra una “fecha de recibo para consultas” (case inquiry date). Si su fecha es anterior, puede enviar a USCIS un e-Request sobre el retraso.',
        'Si el caso es urgente, puede pedir agilización en cualquier momento. Vea nuestra página sobre retrasos y agilización.'
      ] },
      { heading: 'Sobre esta consulta', items: [
        'El estado viene del Case Status API oficial de USCIS. Siempre puede consultarlo usted mismo en el sitio de USCIS.',
        'Consulte solo su propio caso o el de alguien que lo autorizó. Las reglas de USCIS prohíben consultar números de otras personas.',
        'No guardamos el número de esta página. Los números que agregue en su cuenta de Imverica se guardan cifrados para vigilar cambios.',
        'Imverica no es USCIS ni una agencia del gobierno. Preparamos documentos bajo su dirección y no damos asesoría legal.'
      ] }
    ],
    foot: 'Fuentes: Case Status API de USCIS (developer.uscis.gov); tiempos de procesamiento de USCIS (egov.uscis.gov/processing-times). Imverica no está afiliada a USCIS. Imverica no es un bufete de abogados.',
    cta: 'Seguir mi caso en mi cuenta'
  }
};
