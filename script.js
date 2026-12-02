// Лёгкая механика без библиотек: шапка, появление секций, лента,
// бриф-квиз и ИИ-помощник.

document.documentElement.classList.add('js');

// ---------- шапка ----------
var header = document.getElementById('siteHeader');
var onScroll = function () {
  header.classList.toggle('scrolled', window.scrollY > 8);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- появление блоков ----------
var reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  reveals.forEach(function (el) { io.observe(el); });
} else {
  reveals.forEach(function (el) { el.classList.add('in'); });
}

// ---------- лента проектов: перетаскивание мышью ----------
var strip = document.getElementById('strip');
if (strip) {
  var down = false, startX = 0, startLeft = 0;
  strip.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    down = true;
    startX = e.clientX;
    startLeft = strip.scrollLeft;
    strip.classList.add('dragging');
    strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener('pointermove', function (e) {
    if (!down) return;
    strip.scrollLeft = startLeft - (e.clientX - startX);
  });
  var up = function () {
    down = false;
    strip.classList.remove('dragging');
  };
  strip.addEventListener('pointerup', up);
  strip.addEventListener('pointercancel', up);
}

// ---------- год в подвале ----------
document.getElementById('year').textContent = new Date().getFullYear();

/* ============================================================
   БРИФ-КВИЗ
   ============================================================ */

var QUIZ_STEPS = [
  { type: 'chips',
    q: 'Привет! Я бриф-бот Алексея Иванова. За 5 вопросов соберу вашу задачу в готовый бриф — бесплатно и за одну минуту. Поехали?',
    chips: ['Поехали'] },
  { type: 'chips',
    q: 'Что нужно сделать?',
    chips: ['Сайт с автоконтент-заводом', 'Telegram-бот или мини-апп', 'Веб-сервис / автоматизация', 'Пока присматриваюсь'] },
  { type: 'input',
    q: 'Расскажите в двух словах про бизнес: что за продукт и кто клиенты?',
    placeholder: 'Например: стоматология, клиенты из района',
    skip: 'Пропустить' },
  { type: 'chips',
    q: 'Какой бюджет закладываете?',
    chips: ['до 50 000 ₽', '50–100 000 ₽', '100–200 000 ₽', 'Обсудим после расчёта'] },
  { type: 'chips',
    q: 'Когда нужен результат?',
    chips: ['Как можно быстрее', 'В течение месяца', '1–3 месяца', 'Присматриваюсь'] },
  { type: 'input',
    q: 'И последнее: куда прислать расчёт — Telegram или телефон?',
    placeholder: '@логин или +7 …',
    skip: 'Напишу сам в Telegram' }
];

(function () {
  var body = document.getElementById('quizBody');
  if (!body) return;

  var answers = [], step = 0, busy = false;

  function scrollBottom() { body.scrollTop = body.scrollHeight; }

  function addBot(text) {
    var el = document.createElement('div');
    el.className = 'q-msg q-bot';
    el.textContent = text;
    body.appendChild(el);
    scrollBottom();
    return el;
  }

  function addUser(text) {
    var el = document.createElement('div');
    el.className = 'q-msg q-user';
    el.textContent = text;
    body.appendChild(el);
    scrollBottom();
  }

  function typing(on) {
    var old = body.querySelector('.q-typing');
    if (old) old.remove();
    if (!on) return;
    var t = document.createElement('div');
    t.className = 'q-typing';
    t.innerHTML = '<i></i><i></i><i></i>';
    body.appendChild(t);
    scrollBottom();
  }

  function botSay(text, then) {
    busy = true;
    typing(true);
    setTimeout(function () {
      typing(false);
      addBot(text);
      busy = false;
      if (then) then();
      scrollBottom();
    }, 650 + Math.min(text.length * 8, 700));
  }

  function clearControls() {
    var chips = body.querySelector('.q-chips');
    var row = body.querySelector('.q-inputrow');
    if (chips) chips.remove();
    if (row) row.remove();
  }

  function renderChips(list) {
    var wrap = document.createElement('div');
    wrap.className = 'q-chips';
    list.forEach(function (label) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'q-chip';
      b.textContent = label;
      b.addEventListener('click', function () {
        if (busy) return;
        clearControls();
        addUser(label);
        answers.push(label);
        setTimeout(next, 300);
      });
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
    scrollBottom();
  }

  function renderInput(placeholder, skipLabel) {
    var row = document.createElement('div');
    row.className = 'q-inputrow';
    var input = document.createElement('input');
    input.type = 'text';
    input.placeholder = placeholder || '';
    input.maxLength = 200;
    var send = document.createElement('button');
    send.type = 'button';
    send.className = 'q-chip';
    send.textContent = 'Отправить';
    send.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submit();
    });
    function submit() {
      if (busy) return;
      var val = input.value.trim();
      if (!val) { input.focus(); return; }
      clearControls();
      addUser(val);
      answers.push(val);
      setTimeout(next, 300);
    }
    row.appendChild(input);
    row.appendChild(send);
    if (skipLabel) {
      var skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'q-chip';
      skip.textContent = skipLabel;
      skip.addEventListener('click', function () {
        if (busy) return;
        clearControls();
        addUser(skipLabel);
        answers.push('—');
        setTimeout(next, 300);
      });
      row.appendChild(skip);
    }
    body.appendChild(row);
    scrollBottom();
    input.focus();
  }

  function finish() {
    var brief =
      'Бриф с сайта:\n' +
      '1. Задача: ' + answers[1] + '\n' +
      '2. Бизнес: ' + (answers[2] || '—') + '\n' +
      '3. Бюджет: ' + answers[3] + '\n' +
      '4. Срок: ' + answers[4] + '\n' +
      '5. Контакт: ' + (answers[5] || '—');
    botSay('Готово! Вот ваш бриф — я уже вижу его и вернусь с расчётом.', function () {
      var s = document.createElement('div');
      s.className = 'q-summary';
      s.innerHTML = brief.replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/\n/g, '<br>').replace(/(.+?): /g, '<b>$1:</b> ');
      body.appendChild(s);

      var acts = document.createElement('div');
      acts.className = 'q-actions';
      var encoded = encodeURIComponent(brief);
      var tg = document.createElement('a');
      tg.className = 'q-tg';
      tg.href = 'https://t.me/alexivanovj?text=' + encoded;
      tg.target = '_blank';
      tg.rel = 'noopener';
      tg.textContent = 'Отправить в Telegram';
      var wa = document.createElement('a');
      wa.className = 'q-wa';
      wa.href = 'https://wa.me/79378458076?text=' + encoded;
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.textContent = 'Отправить в WhatsApp';
      var copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'Скопировать бриф';
      copy.addEventListener('click', function () {
        var done = function () { copy.textContent = 'Скопировано ✓'; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(brief).then(done, done);
        } else { done(); }
      });
      acts.appendChild(tg);
      acts.appendChild(wa);
      acts.appendChild(copy);
      body.appendChild(acts);
      scrollBottom();
    });
  }

  function next() {
    if (step >= QUIZ_STEPS.length) { finish(); return; }
    var s = QUIZ_STEPS[step];
    botSay(s.q, function () {
      if (s.type === 'chips') {
        renderChips(s.chips);
      } else {
        renderInput(s.placeholder, s.skip);
      }
    });
    step++;
  }

  function restart() {
    clearControls();
    body.innerHTML = '';
    answers = [];
    step = 0;
    busy = false;
    next();
  }

  var restartBtn = document.getElementById('quizRestart');
  restartBtn.addEventListener('click', restart);
  restartBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); restart(); }
  });

  // первый вопрос — когда секция появилась на экране
  if ('IntersectionObserver' in window) {
    var quizOnce = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { next(); obs.disconnect(); }
      });
    }, { threshold: 0.3 });
    quizOnce.observe(document.querySelector('.quiz-panel'));
  } else { next(); }
})();

/* ============================================================
   ИИ-ПОМОЩНИК (DeepSeek)
   endpoint: '' — демо-режим со встроенными ответами.
   После размещения сайта на своём хостинге:
   1) положите api/ai.php рядом с index.html, впишите в него ключ DeepSeek;
   2) здесь укажите endpoint: 'api/ai.php'.
   ============================================================ */

var AI_CFG = {
  endpoint: '',
  welcome: 'Здравствуйте! Я ИИ-помощник Алексея Иванова. Подскажу цены, сроки, расскажу про автоконтент-завод и оптимизацию под нейропоиск. Что интересует?',
  chips: ['Сколько стоит сайт?', 'Что такое автоконтент-завод?', 'Что даёт GEO/AEO?', 'Как быстро делаете?', 'Как связаться?']
};

(function () {
  var fab = document.getElementById('aiFab');
  var panel = document.getElementById('aiPanel');
  var body = document.getElementById('aiBody');
  var chipsBox = document.getElementById('aiChips');
  var input = document.getElementById('aiInput');
  var sendBtn = document.getElementById('aiSend');
  var closeBtn = document.getElementById('aiClose');
  var mode = document.getElementById('aiMode');
  if (!fab || !panel) return;

  var history = [];
  var demoHintShown = false;

  if (AI_CFG.endpoint) mode.textContent = 'DEEPSEEK';

  function addMsg(role, text) {
    var el = document.createElement('div');
    el.className = 'ai-msg ' + role;
    el.textContent = text;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
    return el;
  }

  function renderChips() {
    chipsBox.innerHTML = '';
    AI_CFG.chips.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ai-chip';
      b.textContent = q;
      b.addEventListener('click', function () { send(q); });
      chipsBox.appendChild(b);
    });
  }

  // встроенные ответы для демо-режима (без бэкенда)
  function demoAnswer(text) {
    var t = text.toLowerCase();
    var msg = '';
    if (/цен|стоит|сколько|стоимост|бюджет|деньг|руб/.test(t)) {
      msg = 'Стартовые пакеты (цены запуска, первым трём клиентам):\n— «Лендинг» — 19 900 ₽, срок 1 день;\n— «Сайт под ключ» — 29 900 ₽, 3–5 дней;\n— «Сайт + завод» — 39 900 ₽, ~2 недели;\n— завод отдельно — 24 900 ₽/мес (4–8 статей, позиции, отчёты в Telegram).\nЕщё делаю ботов от 7 000 ₽ и веб-сервисы от 49 000 ₽. Точную цену назову после короткого разговора о задаче — и она фиксируется.';
    } else if (/завод|контент|стать|движок|seo|пози|продвиже/.test(t)) {
      msg = 'Автоконтент-завод — это конвейер: статьи по поисковым запросам генерируются сами, но каждую я вычитаю перед публикацией (сырой ИИ-текст в индекс не идёт — за это пессимизируют). Завод сам отслеживает позиции, шлёт вам отчёты в Telegram каждую неделю и по желанию репостит статьи в Дзен и VK. Сайт начинает приносить заявки из поиска через 3–6 месяцев.';
    } else if (/geo|aeo|нейропо|chatgpt|чгпт|гпт|перпл|алис|нейросет/.test(t)) {
      msg = 'GEO/AEO — оптимизация под нейропоиск: люди спрашивают ChatGPT и Алису, и те отвечают, цитируя конкретные сайты. Я собираю сайт так, чтобы нейросети могли его процитировать: разметка schema.org, структура «вопрос — ответ», конкретные факты и цифры. Живой пример — psyivanov.ru: обращения оттуда приходят прямо из ChatGPT.';
    } else if (/быстр|срок|когда|долго|врем/.test(t)) {
      msg = 'Лендинг «Старт» — около 2 недель. «Сайт с заводом» — месяц на запуск, дальше статьи идут потоком. Точные сроки назову после разговора и закладываю запас — обычно сдаю раньше. За счёт ИИ на рутине работаю заметно быстрее студий.';
    } else if (/связ|контакт|телефон|телегр|написат|заказ|обсуд|пообщ/.test(t)) {
      msg = 'Самый быстрый способ — Telegram: t.me/alexivanovj\nТакже WhatsApp: +7 937 845-80-76 и звонок ежедневно с 9:00 до 21:00.\nИли пройдите бриф-квиз на странице — соберёте задачу в готовый бриф за минуту.';
    } else if (/кейс|пример|psyivanov|работ|портфолио|делал/.test(t)) {
      msg = 'Примеры работ — в разделе «Работы» на этой странице, у каждого кейса живая ссылка. Отдельная гордость — psyivanov.ru: сайт с автоконтентом, который цитирует ChatGPT и приводит клиентов из нейропоиска.';
    } else {
      msg = 'Я подскажу по ценам, срокам, автоконтент-заводу, GEO/AEO и контактам. Если вопрос сложнее — напишите Алексею напрямую: t.me/alexivanovj — он отвечает сам.';
    }
    if (!demoHintShown) {
      msg += '\n\n(сейчас демо-режим; на рабочем хостинге здесь отвечает DeepSeek)';
      demoHintShown = true;
    }
    return msg;
  }

  function reply(text) {
    var el = addMsg('bot', '');
    el.textContent = '…';
    if (!AI_CFG.endpoint) {
      setTimeout(function () { el.textContent = demoAnswer(text); body.scrollTop = body.scrollHeight; }, 550);
      return;
    }
    fetch(AI_CFG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-12) })
    }).then(function (r) { return r.json(); }).then(function (data) {
      var answer = data && data.reply;
      el.textContent = answer || 'ИИ сейчас не отвечает. Напишите лучше Алексею: t.me/alexivanovj';
      body.scrollTop = body.scrollHeight;
    }).catch(function () {
      el.textContent = 'Не удалось связаться с ИИ. Напишите Алексею напрямую: t.me/alexivanovj';
    });
  }

  function send(text) {
    var val = (text || input.value).trim();
    if (!val) return;
    input.value = '';
    addMsg('user', val);
    history.push({ role: 'user', content: val });
    reply(val);
  }

  function open() {
    panel.hidden = false;
    if (!body.children.length) {
      addMsg('bot', AI_CFG.welcome);
      history.push({ role: 'assistant', content: AI_CFG.welcome });
      renderChips();
    }
    input.focus();
  }
  function close() { panel.hidden = true; }

  fab.addEventListener('click', function () {
    panel.hidden ? open() : close();
  });
  fab.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); panel.hidden ? open() : close(); }
  });
  closeBtn.addEventListener('click', close);
  sendBtn.addEventListener('click', function () { send(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') send();
  });
})();

/* ================== КОНСТРУКТОР СМЕТЫ ================== */
(function () {
  var root = document.getElementById('builder');
  if (!root) return;

  var BASES = {
    landing: { name: 'Лендинг', price: 19900 },
    site: { name: 'Сайт', price: 29900 }
  };
  var ADDONS = {
    ai: { name: 'ИИ-помощник', price: 5000 },
    bot: { name: 'Telegram/MAX-бот', price: 7000 },
    metrika: { name: 'Метрика и цели', price: 3000 },
    copy: { name: 'Копирайтинг, 5 статей', price: 7500 }
  };

  var bases = root.querySelectorAll('input[name="builderBase"]');
  var addons = root.querySelectorAll('input[name="builderAddon"]');
  var listEl = document.getElementById('builderList');
  var sumEl = document.getElementById('builderSum');
  var discRow = document.getElementById('builderDiscountRow');
  var pctEl = document.getElementById('builderPct');
  var discEl = document.getElementById('builderDiscount');
  var totalEl = document.getElementById('builderTotal');
  var cta = document.getElementById('builderCta');

  var modal = document.getElementById('briefModal');
  var backdrop = document.getElementById('briefBackdrop');
  var closeBtn = document.getElementById('briefClose');
  var configEl = document.getElementById('briefConfig');
  var taskEl = document.getElementById('briefTask');
  var whenEl = document.getElementById('briefWhen');
  var contactEl = document.getElementById('briefContact');
  var consentEl = document.getElementById('briefConsent');
  var sendBtn = document.getElementById('briefSend');
  var hintEl = document.getElementById('briefHint');

  function money(n) {
    return n.toLocaleString('ru-RU') + ' ₽';
  }
  function pctFor(count) {
    if (count >= 4) return 15;
    if (count >= 3) return 10;
    if (count >= 2) return 5;
    return 0;
  }
  function read() {
    var baseId = 'landing';
    bases.forEach(function (b) { if (b.checked) baseId = b.value; });
    var sel = [];
    addons.forEach(function (a) { if (a.checked) sel.push(a.value); });
    var base = BASES[baseId];
    var addonsSum = 0;
    sel.forEach(function (id) { addonsSum += ADDONS[id].price; });
    var pct = pctFor(sel.length);
    var disc = Math.round(addonsSum * pct / 100);
    return {
      baseId: baseId,
      base: base,
      sel: sel,
      addonsSum: addonsSum,
      pct: pct,
      disc: disc,
      sum: base.price + addonsSum,
      total: base.price + addonsSum - disc
    };
  }
  function render() {
    var s = read();
    var html = '<li><span>' + s.base.name + '</span><span>' + money(s.base.price) + '</span></li>';
    s.sel.forEach(function (id) {
      html += '<li><span>' + ADDONS[id].name + '</span><span>' + money(ADDONS[id].price) + '</span></li>';
    });
    listEl.innerHTML = html;
    sumEl.textContent = money(s.sum);
    discRow.hidden = s.pct === 0;
    pctEl.textContent = s.pct + '%';
    discEl.textContent = '−' + money(s.disc);
    totalEl.textContent = money(s.total);
  }
  function configText() {
    var s = read();
    var lines = ['Основа: ' + s.base.name + ' — ' + money(s.base.price)];
    s.sel.forEach(function (id) { lines.push(ADDONS[id].name + ' — ' + money(ADDONS[id].price)); });
    lines.push('Сумма: ' + money(s.sum));
    if (s.pct) lines.push('Скидка ' + s.pct + '%: −' + money(s.disc));
    lines.push('Итого: ' + money(s.total));
    return lines.join('\n');
  }
  function openModal() {
    configEl.textContent = configText();
    hintEl.hidden = true;
    hintEl.classList.remove('err');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { taskEl.focus(); }, 60);
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }
  function buildMessage() {
    var s = read();
    var parts = ['Здравствуйте! Собрал набор на сайте:'];
    parts.push('— Основа: ' + s.base.name + ' — ' + money(s.base.price));
    s.sel.forEach(function (id) { parts.push('— ' + ADDONS[id].name + ' — ' + money(ADDONS[id].price)); });
    parts.push('');
    parts.push('Сумма: ' + money(s.sum));
    if (s.pct) parts.push('Скидка ' + s.pct + '%: −' + money(s.disc));
    parts.push('Итого: ' + money(s.total));
    var task = taskEl.value.trim();
    if (task) { parts.push(''); parts.push('Задача: ' + task); }
    parts.push('Срок: ' + whenEl.value);
    var contact = contactEl.value.trim();
    if (contact) { parts.push('Контакт: ' + contact); }
    return parts.join('\n');
  }

  bases.forEach(function (b) { b.addEventListener('change', render); });
  addons.forEach(function (a) { a.addEventListener('change', render); });
  cta.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  sendBtn.addEventListener('click', function () {
    var contact = contactEl.value.trim();
    if (!contact) {
      hintEl.hidden = false;
      hintEl.classList.add('err');
      hintEl.textContent = 'Оставьте Telegram или телефон — иначе не смогу ответить.';
      contactEl.focus();
      return;
    }
    if (!consentEl.checked) {
      hintEl.hidden = false;
      hintEl.classList.add('err');
      hintEl.textContent = 'Нужно согласие на обработку данных.';
      return;
    }
    var text = buildMessage();
    var url = 'https://t.me/alexivanovj?text=' + encodeURIComponent(text);
    window.open(url, '_blank', 'noopener');
    hintEl.hidden = false;
    hintEl.classList.remove('err');
    hintEl.textContent = 'Открыл Telegram — осталось нажать «Отправить» в чате.';
  });

  render();
})();
