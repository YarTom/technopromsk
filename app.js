const CONFIG = {
  companyName: 'ООО «ТЕХНОПРО»',
  email: 'technopro.msk@yandex.ru',
  phoneDisplay: '+7 (921) 609-79-98',   // со старого technopromsk.ru
  phoneHref: 'tel:+79216097998',
  /**
   * Опционально: укажите URL обработчика формы (например, 'send.php' или FormSubmit endpoint).
   * Если оставить пустым — откроется почтовый клиент (mailto:) с готовым текстом заявки
   * + появится кнопка копирования текста заявки в буфер обмена.
   */
  formEndpoint: '',
};

/* =====================================================================
   Применение конфига контактов
   ===================================================================== */
document.querySelectorAll('[data-config-phone]').forEach((el) => {
  el.textContent = CONFIG.phoneDisplay;
});
document.querySelectorAll('[data-config-phone-link]').forEach((el) => {
  el.setAttribute('href', CONFIG.phoneHref);
});

/* =====================================================================
   Мобильное меню
   ===================================================================== */
const burgerBtn = document.getElementById('burgerBtn');
const mobileNav = document.getElementById('mobileNav');

if (burgerBtn && mobileNav) {
  burgerBtn.addEventListener('click', () => {
    const isOpen = burgerBtn.getAttribute('aria-expanded') === 'true';
    burgerBtn.setAttribute('aria-expanded', String(!isOpen));
    mobileNav.hidden = isOpen;
  });
  mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      burgerBtn.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    });
  });
}

/* =====================================================================
   Фильтр автопарка + предвыбор техники в форме
   ===================================================================== */
const filterButtons = document.querySelectorAll('.tab');
const cards = document.querySelectorAll('.machine');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter;
    filterButtons.forEach((b) => {
      b.classList.toggle('is-active', b === btn);
      b.setAttribute('aria-selected', String(b === btn));
    });
    cards.forEach((card) => {
      const cats = (card.dataset.category || '').split(' ');
      const show = filter === 'all' || cats.includes(filter);
      card.classList.toggle('is-hidden', !show);
    });
  });
});

const machineSelect = document.getElementById('machineSelect');
document.querySelectorAll('.js-order').forEach((btn) => {
  btn.addEventListener('click', () => {
    const machine = btn.dataset.machine;
    if (machineSelect && machine) {
      machineSelect.value = machine;
    }
    const req = document.getElementById('request');
    if (req) req.scrollIntoView({ behavior: 'smooth' });
  });
});

/* =====================================================================
   Маска телефона (+7) и отправка формы заявки
   ===================================================================== */
const phoneInput = document.getElementById('phoneInput');
if (phoneInput) {
  const formatPhone = (raw) => {
    let digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    else if (!digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    let out = '+7';
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length > 4) out += ') ' + digits.slice(4, 7);
    if (digits.length > 7) out += '-' + digits.slice(7, 9);
    if (digits.length > 9) out += '-' + digits.slice(9, 11);
    return out;
  };

  phoneInput.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && phoneInput.value.replace(/\D/g, '').length <= 1) {
      phoneInput.value = '';
    }
  });

  phoneInput.addEventListener('input', () => {
    const raw = phoneInput.value;
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 0 || (digits.length === 1 && (digits === '7' || digits === '8') && raw.length <= 2)) {
      if (raw.length === 0) return;
    }
    phoneInput.value = formatPhone(raw);
  });
}

const orderForm = document.getElementById('orderForm');
const formStatus = document.getElementById('formStatus');
const submitBtn = document.getElementById('submitBtn');

function showStatus(html, type) {
  if (!formStatus) return;
  formStatus.innerHTML = html;
  formStatus.className = `form-feedback is-${type}`;
  formStatus.hidden = false;
}

if (orderForm) {
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(orderForm);
    const name = String(formData.get('name') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const machine = String(formData.get('machine') || '').trim();
    const comment = String(formData.get('comment') || '').trim();

    if (!name || phone.replace(/\D/g, '').length < 11) {
      showStatus('Пожалуйста, укажите имя и полный номер телефона (+7 XXX XXX-XX-XX).', 'error');
      return;
    }

    const bodyText = [
      `Новая заявка с сайта ${CONFIG.companyName}`,
      `Имя: ${name}`,
      `Телефон: ${phone}`,
      `Техника: ${machine}`,
      `Комментарий: ${comment || '—'}`,
    ].join('\n');

    if (CONFIG.formEndpoint) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправка…';
      try {
        const res = await fetch(CONFIG.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name, phone, machine, comment, _subject: `Заявка: ${machine} — ${name}` }),
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        showStatus(`Заявка отправлена на <strong>${CONFIG.email}</strong>. Скоро перезвоним!`, 'success');
        orderForm.reset();
      } catch (err) {
        showStatus(`Не удалось отправить автоматически. Напишите на <a href="mailto:${CONFIG.email}">${CONFIG.email}</a> или позвоните.`, 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Отправить заявку на почту';
      }
      return;
    }

    // Режим без бэкенда: открываем почтовый клиент + даём кнопку копирования
    const subject = encodeURIComponent(`Заявка на аренду: ${machine} (${name})`);
    const body = encodeURIComponent(bodyText);
    const mailtoUrl = `mailto:${CONFIG.email}?subject=${subject}&body=${body}`;

    showStatus(
      `Готово! Если почтовый клиент не открылся автоматически, <a href="${mailtoUrl}">нажмите здесь</a> или <a href="#" id="copyReqLink">скопируйте текст заявки</a> и отправьте на <strong>${CONFIG.email}</strong>.`,
      'success'
    );

    const copyLink = document.getElementById('copyReqLink');
    if (copyLink && navigator.clipboard) {
      copyLink.addEventListener('click', async (ev) => {
        ev.preventDefault();
        await navigator.clipboard.writeText(bodyText);
        copyLink.textContent = 'скопировано!';
      });
    }

    window.location.href = mailtoUrl;
  });
}

/* =====================================================================
   БРУТАЛЬНЫЙ ПРОЕЗД ГУСЕНИЧНОГО ЭКСКАВАТОРА (High-DPI Canvas)
   - Реалистичные движущиеся стальные траки и опорные катки
   - Гидравлическая стрела, рукоять, цилиндры и зубчатый ковш
   - Выхлопной дым, пыль, летящая крошка/гравий из-под гусениц
   - Перманентные отпечатки гусениц на асфальте
   - Свет фар + проблесковый маячок + лёгкая вибрация корпуса
   - Опциональный синтезированный дизельный рокот (Web Audio, выкл. по умолчанию)
   ===================================================================== */
(function initExcavatorDrive() {
  const canvas = document.getElementById('excavatorCanvas');
  const stage = document.getElementById('excavatorStage');
  const replayBtn = document.getElementById('replayExcavatorBtn');
  const statusEl = document.getElementById('excavatorStatus');
  const soundBtn = document.getElementById('soundToggleBtn');
  const soundLabel = document.getElementById('soundToggleLabel');

  if (!canvas || !stage) return;
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let groundY = 0;

  let rafId = null;
  let lastTime = 0;
  let elapsed = 0;
  let isDriving = false;

  // Координаты и состояние экскаватора
  const exc = {
    x: -360,
    speed: 0,
    targetSpeed: 310,
    trackPhase: 0,
    bobPhase: 0,
    boomAngle: 0,
    lastMarkX: -999,
  };

  let particles = [];
  let exhaust = [];
  let treadMarks = [];

  // Опциональный звук дизельного двигателя (Web Audio API)
  let audioCtx = null;
  let engineGain = null;
  let soundEnabled = false;

  function ensureAudio() {
    if (audioCtx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();
    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0;
    engineGain.connect(audioCtx.destination);

    // Низкий дизельный рокот (две расстроенные пилы + LP фильтр)
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 115;
    filter.connect(engineGain);

    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 42;
    osc1.connect(filter);
    osc1.start();

    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 84.5;
    osc2.connect(filter);
    osc2.start();
  }

  function updateAudioLevel(level) {
    if (!audioCtx || !engineGain) return;
    const target = soundEnabled ? level : 0;
    engineGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
      if (soundLabel) soundLabel.textContent = soundEnabled ? 'Звук: вкл' : 'Звук: выкл';
      const wave = soundBtn.querySelector('.sound-wave');
      if (wave) wave.setAttribute('opacity', soundEnabled ? '1' : '0.3');
      if (soundEnabled) {
        ensureAudio();
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      }
      updateAudioLevel(isDriving ? 0.09 : 0);
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    groundY = height - 56;
  }

  function spawnDust(x, y, intensity) {
    for (let i = 0; i < intensity; i++) {
      const roll = Math.random();
      const isSpark = roll < 0.08;
      const isGravel = !isSpark && roll < 0.36;
      particles.push({
        x: x + (Math.random() - 0.5) * 34,
        y: y - Math.random() * 5,
        vx: isSpark
          ? -120 - Math.random() * 180
          : -55 - Math.random() * (isGravel ? 175 : 95),
        vy: isSpark
          ? -55 - Math.random() * 90
          : isGravel
            ? -65 - Math.random() * 95
            : -18 - Math.random() * 42,
        r: isSpark
          ? 1.8 + Math.random() * 1.4
          : isGravel
            ? 2 + Math.random() * 3.2
            : 9 + Math.random() * 18,
        life: 0,
        maxLife: isSpark
          ? 0.24 + Math.random() * 0.2
          : isGravel
            ? 0.5 + Math.random() * 0.4
            : 0.9 + Math.random() * 0.75,
        gravel: isGravel,
        spark: isSpark,
        alpha: isSpark ? 1 : isGravel ? 0.92 : 0.34 + Math.random() * 0.24,
      });
    }
  }

  function spawnExhaust(x, y) {
    // Густой пульсирующий дизельный выхлоп
    exhaust.push({
      x: x + (Math.random() - 0.5) * 4,
      y,
      vx: -48 - Math.random() * 58,
      vy: -42 - Math.random() * 34,
      r: 5.5 + Math.random() * 4.5,
      life: 0,
      maxLife: 1.05 + Math.random() * 0.65,
    });
  }

  function drawRoadAndTracks() {
    // Однородное минималистичное полотно дороги (без города и градиентов)
    ctx.fillStyle = '#343942';
    ctx.fillRect(0, groundY - 2, width, height - groundY + 2);

    // Верхняя кромка дороги
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(0, groundY - 2, width, 2);

    // Следы от стальных грунтозацепов
    for (let i = 0; i < treadMarks.length; i++) {
      const m = treadMarks[i];
      ctx.fillStyle = `rgba(14, 17, 22, ${m.alpha * 0.68})`;
      ctx.fillRect(m.x, groundY + 4, 13, 8);
    }
  }

  function drawParticles() {
    // Густой дизельный выхлоп (чётко читается на светлом фоне)
    for (let i = exhaust.length - 1; i >= 0; i--) {
      const p = exhaust[i];
      const t = p.life / p.maxLife;
      const alpha = (1 - t) * 0.48;
      ctx.beginPath();
      ctx.fillStyle = `rgba(42, 46, 54, ${alpha})`;
      ctx.arc(p.x, p.y, p.r * (1 + t * 2.8), 0, Math.PI * 2);
      ctx.fill();
    }

    // Пыль, комки грунта/щебня и искры из-под стальных траков
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const t = p.life / p.maxLife;
      if (p.spark) {
        ctx.fillStyle = `rgba(255, 196, 46, ${(1 - t) * p.alpha})`;
        ctx.fillRect(p.x, p.y, p.r * 2.2, p.r * 0.9);
      } else if (p.gravel) {
        ctx.fillStyle = `rgba(68, 60, 48, ${(1 - t) * p.alpha})`;
        ctx.fillRect(p.x, p.y, p.r, p.r);
      } else {
        ctx.beginPath();
        ctx.fillStyle = `rgba(116, 108, 94, ${(1 - t) * (p.alpha * 0.72)})`;
        ctx.arc(p.x, p.y, p.r * (1 + t * 1.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHydraulicCylinder(ax, ay, bx, by, barrelLength, barrelWidth, rodWidth) {
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const angle = Math.atan2(dy, dx);
    const bl = Math.min(barrelLength, dist - 6);

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);

    // Хромированный шток (под корпусом цилиндра)
    ctx.strokeStyle = '#9aa3b2';
    ctx.lineWidth = rodWidth + 1.5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(Math.max(4, bl - 4), 0);
    ctx.lineTo(dist, 0);
    ctx.stroke();

    ctx.strokeStyle = '#eef2f7';
    ctx.lineWidth = rodWidth - 1;
    ctx.beginPath();
    ctx.moveTo(Math.max(4, bl - 4), -0.6);
    ctx.lineTo(dist, -0.6);
    ctx.stroke();

    // Корпус гидроцилиндра
    ctx.fillStyle = '#181c23';
    ctx.strokeStyle = '#0e1014';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(0, -barrelWidth / 2, bl, barrelWidth, 2);
    ctx.fill();
    ctx.stroke();

    // Грязесъёмное кольцо / крышка
    ctx.fillStyle = '#38404d';
    ctx.fillRect(bl - 4, -barrelWidth / 2 - 0.5, 4, barrelWidth + 1);

    // Проушины и шарнирные пальцы
    [0, dist].forEach((px) => {
      ctx.fillStyle = '#252b35';
      ctx.beginPath();
      ctx.arc(px, 0, barrelWidth * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d3d8e0';
      ctx.beginPath();
      ctx.arc(px, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function localToParent(px, py, tx, ty, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return {
      x: tx + px * c - py * s,
      y: ty + px * s + py * c,
    };
  }

  function drawExcavator(x, y, dt) {
    const scale = width < 580 ? 1.25 : width < 820 ? 1.55 : 1.9;
    const bob = isDriving ? Math.sin(exc.bobPhase) * 1.4 : Math.sin(elapsed * 2.5) * 0.4;
    const pitch = isDriving ? Math.cos(exc.bobPhase * 0.5) * 0.011 : 0;
    const boomLift = isDriving ? Math.sin(exc.bobPhase * 0.28) * 0.038 : Math.sin(elapsed * 1.2) * 0.015;

    // Углы сочленений (строгая кинематика)
    const boomPivot = { x: 34, y: -25 };
    const boomAngle = -0.58 + boomLift;
    const stickPivot = { x: 126, y: -4 };
    const stickAngle = 1.62 + boomLift * 0.55;
    const bucketPivot = { x: 82, y: 0 };
    // Абсолютный угол ковша ~ +14° (поджат в транспортном положении, зубья смотрят назад-влево)
    const bucketWorldAngle = 0.24 + Math.sin(exc.bobPhase * 0.45) * 0.04;
    const bucketAngle = bucketWorldAngle - (boomAngle + stickAngle);

    // Учёт масштаба для точного шага гусениц без проскальзывания
    const trackDist = exc.trackPhase / scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Тень под гусеницами
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 94, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Конус света от фары на передней кромке платформы
    const beamOrigin = localToParent(52, -19, 0, -37 + bob, pitch);
    const beamGrad = ctx.createLinearGradient(beamOrigin.x, beamOrigin.y, beamOrigin.x + 240, 2);
    beamGrad.addColorStop(0, 'rgba(255, 228, 130, 0.34)');
    beamGrad.addColorStop(0.55, 'rgba(255, 204, 80, 0.10)');
    beamGrad.addColorStop(1, 'rgba(255, 204, 80, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamOrigin.x, beamOrigin.y - 3);
    ctx.lineTo(beamOrigin.x + 250, -28);
    ctx.lineTo(beamOrigin.x + 240, 12);
    ctx.lineTo(beamOrigin.x, beamOrigin.y + 4);
    ctx.closePath();
    ctx.fill();

    // === ГУСЕНИЧНАЯ ТЕЛЕЖКА ===
    const r = 15;
    const halfStraight = 65; // центры колёс на -65 и +65
    const tx = -halfStraight - r; // -80
    const tw = (halfStraight + r) * 2; // 160
    const ty = -r * 2; // -30
    const th = r * 2; // 30
    const cyTrack = -r; // -15

    // Внешний контур стальной ленты
    ctx.fillStyle = '#101318';
    ctx.strokeStyle = '#333945';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, r);
    ctx.fill();
    ctx.stroke();

    // Анимированные траки (грунтозацепы) по всему замкнутому периметру капсулы
    const straightLen = halfStraight * 2; // 130
    const arcLen = Math.PI * r; // ~47.12
    const perimeter = straightLen * 2 + arcLen * 2;
    const padCount = 26;
    const padSpacing = perimeter / padCount;
    const phase = ((trackDist % perimeter) + perimeter) % perimeter;

    ctx.fillStyle = '#566070';
    ctx.strokeStyle = '#14171d';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < padCount; i++) {
      const s = (i * padSpacing + phase) % perimeter;
      let px = 0;
      let py = 0;
      let normalAngle = 0;

      if (s < straightLen) {
        // Верхняя ветвь: едет вперёд (слева направо)
        px = -halfStraight + s;
        py = -r * 2;
        normalAngle = 0;
      } else if (s < straightLen + arcLen) {
        // Правое направляющее колесо (по часовой стрелке)
        const u = (s - straightLen) / r;
        px = halfStraight + Math.sin(u) * r;
        py = cyTrack - Math.cos(u) * r;
        normalAngle = u;
      } else if (s < straightLen * 2 + arcLen) {
        // Нижняя ветвь: стоит на земле (едет назад относительно машины)
        const d = s - (straightLen + arcLen);
        px = halfStraight - d;
        py = 0;
        normalAngle = Math.PI;
      } else {
        // Левая ведущая звёздочка (по часовой стрелке)
        const u = (s - (straightLen * 2 + arcLen)) / r;
        px = -halfStraight - Math.sin(u) * r;
        py = cyTrack + Math.cos(u) * r;
        normalAngle = Math.PI + u;
      }

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(normalAngle);
      ctx.fillRect(-3.8, -2.8, 7.6, 3.2);
      ctx.strokeRect(-3.8, -2.8, 7.6, 3.2);
      ctx.restore();
    }

    // Внутренняя рама гусеничной тележки
    ctx.fillStyle = '#1c2029';
    ctx.strokeStyle = '#2d3340';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-halfStraight + 2, ty + 6, halfStraight * 2 - 4, th - 12, 5);
    ctx.fill();
    ctx.stroke();

    // Центральный защитный брус тележки
    ctx.fillStyle = '#272c38';
    ctx.fillRect(-46, cyTrack - 3.5, 92, 7);

    // Ведущее (левое) и направляющее (правое) колёса
    [-halfStraight, halfStraight].forEach((wx, idx) => {
      ctx.save();
      ctx.translate(wx, cyTrack);
      ctx.rotate(trackDist / r);

      ctx.fillStyle = '#2a303c';
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475061';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Спицы / ступица
      ctx.strokeStyle = idx === 0 ? '#f2b705' : '#7b8596';
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -6.5, Math.sin(a) * -6.5);
        ctx.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
        ctx.stroke();
      }
      ctx.fillStyle = '#15181e';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 5 опорных катков (нижних)
    for (let i = -2; i <= 2; i++) {
      const rx = i * 20;
      const ry = -6.5;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(trackDist / 4.2);
      ctx.fillStyle = '#3a4150';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#181c23';
      ctx.fillRect(-2.5, -0.9, 5, 1.8);
      ctx.restore();
    }

    // 2 поддерживающих ролика (верхних)
    [-26, 26].forEach((rx) => {
      ctx.fillStyle = '#323846';
      ctx.beginPath();
      ctx.arc(rx, ty + 5.5, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Опорно-поворотный круг (ОПУ)
    ctx.fillStyle = '#232832';
    ctx.fillRect(-35, -37, 70, 8);
    ctx.fillStyle = '#12151b';
    ctx.fillRect(-35, -34, 70, 2);

    // === ПОВОРОТНАЯ ПЛАТФОРМА (С ВИБРАЦИЕЙ ДИЗЕЛЯ) ===
    ctx.save();
    ctx.translate(0, -37 + bob);
    ctx.rotate(pitch);

    // 1. Несущая рама платформы (непрерывная от противовеса до кронштейна стрелы и фары)
    ctx.fillStyle = '#1c2028';
    ctx.strokeStyle = '#0f1217';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-82, 0);
    ctx.lineTo(-82, -10);
    ctx.lineTo(54, -10);
    ctx.lineTo(54, -2);
    ctx.lineTo(48, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Выхлопная труба (крепится к крышке моторного отсека)
    ctx.fillStyle = '#2b303b';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1;
    ctx.fillRect(-57, -56, 6, 18);
    ctx.strokeRect(-57, -56, 6, 18);
    // Оголовок трубы
    ctx.beginPath();
    ctx.moveTo(-61, -56);
    ctx.lineTo(-51, -56);
    ctx.lineTo(-53, -60);
    ctx.lineTo(-60, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Моторный отсек + противовес (строго на раме)
    const defineHoodPath = () => {
      ctx.beginPath();
      ctx.moveTo(-82, -8);
      ctx.lineTo(-86, -24);
      ctx.lineTo(-78, -39);
      ctx.lineTo(4, -39);
      ctx.lineTo(4, -8);
      ctx.closePath();
    };

    ctx.fillStyle = '#f2b705';
    defineHoodPath();
    ctx.fill();

    ctx.save();
    defineHoodPath();
    ctx.clip();

    // Противовес (задняя часть)
    ctx.fillStyle = '#1a1e26';
    ctx.fillRect(-90, -26, 28, 22);

    // Светоотражающие полосы на противовесе
    ctx.fillStyle = '#f2b705';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-86 + i * 7, -8);
      ctx.lineTo(-81 + i * 7, -18);
      ctx.lineTo(-77 + i * 7, -18);
      ctx.lineTo(-82 + i * 7, -8);
      ctx.closePath();
      ctx.fill();
    }

    // Фирменная тёмная полоса вдоль капота
    ctx.fillStyle = '#181c23';
    ctx.fillRect(-62, -31, 68, 7);

    // Вентиляционные решётки дизеля
    ctx.fillStyle = '#2c323e';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(-52 + i * 8.5, -20, 4.5, 9);
    }

    ctx.restore();

    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.5;
    defineHoodPath();
    ctx.stroke();

    // Задний габаритный огонь
    ctx.fillStyle = '#e53e3e';
    ctx.fillRect(-85, -31, 3, 5);

    // 4. Кабина оператора (прочно стоит на раме y = -8)
    // Нижний жёлтый короб/дверь кабины
    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-1, -8);
    ctx.lineTo(-1, -40);
    ctx.lineTo(48, -40);
    ctx.lineTo(52, -24);
    ctx.lineTo(52, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Тёмный молдинг двери и ручка
    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(10, -26, 8, 3);
    ctx.strokeStyle = '#1b1f27';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(4, -37, 22, 26);

    // Верхний остеклённый каркас кабины (ROPS)
    ctx.fillStyle = '#171b22';
    ctx.beginPath();
    ctx.moveTo(-1, -40);
    ctx.lineTo(6, -77);
    ctx.lineTo(39, -77);
    ctx.lineTo(48, -40);
    ctx.closePath();
    ctx.fill();

    // Тонированное стекло с лёгким бликом
    const glassGrad = ctx.createLinearGradient(8, -73, 42, -43);
    glassGrad.addColorStop(0, '#4a5c70');
    glassGrad.addColorStop(0.35, '#263240');
    glassGrad.addColorStop(1, '#121820');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(4, -43);
    ctx.lineTo(10, -72);
    ctx.lineTo(35, -72);
    ctx.lineTo(43, -43);
    ctx.closePath();
    ctx.fill();

    // Силуэт оператора внутри кабины
    ctx.fillStyle = 'rgba(10, 12, 16, 0.55)';
    ctx.beginPath();
    ctx.arc(21, -59, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -43);
    ctx.lineTo(16, -54);
    ctx.lineTo(26, -54);
    ctx.lineTo(28, -43);
    ctx.closePath();
    ctx.fill();

    // Перемычка окна
    ctx.strokeStyle = '#15181e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(27, -72);
    ctx.lineTo(31, -43);
    ctx.stroke();

    // Блик на лобовом стекле
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(12, -71);
    ctx.lineTo(18, -71);
    ctx.lineTo(11, -44);
    ctx.lineTo(6, -44);
    ctx.closePath();
    ctx.fill();

    // Жёлтая рама кабины (стойки и крыша)
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-1, -40);
    ctx.lineTo(6, -77);
    ctx.lineTo(39, -77);
    ctx.lineTo(48, -40);
    ctx.stroke();

    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5, -78.5);
    ctx.lineTo(40, -78.5);
    ctx.stroke();

    // Рабочий прожектор на козырьке крыши
    ctx.fillStyle = '#1c2028';
    ctx.fillRect(39, -78, 5, 5);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(43, -77.5, 2, 4);

    // Проблесковый маячок на крыше
    const strobe = Math.max(0, Math.sin(elapsed * 9));
    ctx.fillStyle = strobe > 0.4 ? '#ffcb2e' : '#8a6200';
    ctx.beginPath();
    ctx.roundRect(19, -85, 7, 7, 2);
    ctx.fill();
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (strobe > 0.4) {
      const glow = ctx.createRadialGradient(22.5, -82, 2, 22.5, -82, 24);
      glow.addColorStop(0, 'rgba(255, 200, 40, 0.65)');
      glow.addColorStop(1, 'rgba(255, 200, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(22.5, -82, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Передний кронштейн стрелы (жёстко приварен к раме y = -8)
    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.lineTo(28, -32);
    ctx.lineTo(42, -31);
    ctx.lineTo(54, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Основная фара (жёстко в корпусе передней панели)
    ctx.fillStyle = '#15181e';
    ctx.fillRect(48, -23, 6, 8);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(51.5, -22, 3, 6);

    // 6. ГИДРОЦИЛИНДР СТРЕЛЫ (точная кинематика в координатах платформы)
    const boomCylBase = { x: 50, y: -11 };
    const boomCylRodLocal = { x: 52, y: 2 };
    const boomCylRod = localToParent(boomCylRodLocal.x, boomCylRodLocal.y, boomPivot.x, boomPivot.y, boomAngle);
    drawHydraulicCylinder(boomCylBase.x, boomCylBase.y, boomCylRod.x, boomCylRod.y, 34, 7.5, 4);

    // === СТРЕЛА ===
    ctx.save();
    ctx.translate(boomPivot.x, boomPivot.y);
    ctx.rotate(boomAngle);

    // Гибкие гидравлические шланги вдоль изгиба стрелы
    ctx.strokeStyle = '#171a21';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, -8);
    ctx.quadraticCurveTo(60, -40, 114, -14);
    ctx.stroke();

    // Основная изогнутая стрела
    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, 7);
    ctx.lineTo(-4, -7);
    ctx.lineTo(56, -26);
    ctx.lineTo(128, -9);
    ctx.lineTo(128, 3);
    ctx.lineTo(62, -6);
    ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Усилительная косынка / ребро жёсткости на изгибе
    ctx.fillStyle = '#c98f00';
    ctx.beginPath();
    ctx.moveTo(46, -20);
    ctx.lineTo(70, -21);
    ctx.lineTo(64, -9);
    ctx.closePath();
    ctx.fill();

    // Кронштейн крепления штока цилиндра стрелы
    ctx.fillStyle = '#262b35';
    ctx.beginPath();
    ctx.arc(boomCylRodLocal.x, boomCylRodLocal.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // Главный шарнир стрелы (в основании)
    ctx.fillStyle = '#181c23';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d3d8e0';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // ГИДРОЦИЛИНДР РУКОЯТИ (сверху на стреле, точная кинематика)
    const stickCylBase = { x: 46, y: -27 };
    const stickCylRodLocal = { x: -10, y: -15 };
    const stickCylRod = localToParent(stickCylRodLocal.x, stickCylRodLocal.y, stickPivot.x, stickPivot.y, stickAngle);
    drawHydraulicCylinder(stickCylBase.x, stickCylBase.y, stickCylRod.x, stickCylRod.y, 38, 6.5, 3.5);

    // === РУКОЯТЬ (STICK) ===
    ctx.save();
    ctx.translate(stickPivot.x, stickPivot.y);
    ctx.rotate(stickAngle);

    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.lineTo(2, -16);
    ctx.lineTo(84, -4.5);
    ctx.lineTo(84, 4.5);
    ctx.lineTo(-4, 9);
    ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Проушина шарнира стрела-рукоять
    ctx.fillStyle = '#181c23';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d3d8e0';
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();

    // ГИДРОЦИЛИНДР КОВША (вдоль верхней части рукояти к тяге ковша)
    const bucketCylBase = { x: 16, y: -11 };
    const bucketCylRodLocal = { x: 2, y: -11 };
    const bucketCylRod = localToParent(bucketCylRodLocal.x, bucketCylRodLocal.y, bucketPivot.x, bucketPivot.y, bucketAngle);
    drawHydraulicCylinder(bucketCylBase.x, bucketCylBase.y, bucketCylRod.x, bucketCylRod.y, 34, 5.5, 3);

    // === КОВШ (строго на шарнире 82, 0; плоская спинка + прямой срез + зубья по линии кромки) ===
    ctx.save();
    ctx.translate(bucketPivot.x, bucketPivot.y);
    ctx.rotate(bucketAngle);

    // Тяга (dog-bone linkage) от штока цилиндра к уху ковша
    ctx.strokeStyle = '#262b35';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bucketCylRodLocal.x, bucketCylRodLocal.y);
    ctx.lineTo(10, -2);
    ctx.stroke();

    // Короткая рычажная тяга к самой рукояти (для визуальной полноты шарнирного четырёхзвенника)
    ctx.strokeStyle = '#3b4352';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bucketCylRodLocal.x, bucketCylRodLocal.y);
    ctx.lineTo(-4, -2);
    ctx.stroke();

    // 1. Внутренняя полость / задняя стенка (тёмная тень внутри ковша)
    ctx.fillStyle = '#0e1116';
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(10, 4);
    ctx.quadraticCurveTo(22, 16, 15, 27);
    ctx.quadraticCurveTo(6, 33, -18, 26);
    ctx.closePath();
    ctx.fill();

    // 2. Основной стальной корпус ковша (классический профиль экскаваторного ковша)
    const bucketGrad = ctx.createLinearGradient(-18, 4, 22, 30);
    bucketGrad.addColorStop(0, '#464f60');
    bucketGrad.addColorStop(0.5, '#2b323f');
    bucketGrad.addColorStop(1, '#181c24');
    ctx.fillStyle = bucketGrad;
    ctx.strokeStyle = '#0f1217';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.lineTo(11, 2);
    // Округлая усиленная спинка (пятка ковша)
    ctx.lineTo(17, 9);
    ctx.quadraticCurveTo(23, 20, 14, 29);
    ctx.quadraticCurveTo(5, 34, -6, 31);
    // Плоское днище к режущей кромке
    ctx.lineTo(-20, 27);
    // Скошенная боковина (щёчка) к передней верхней кромке
    ctx.lineTo(-17, 17);
    ctx.lineTo(-11, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Боковой вырез зева (видна толщина стенки и полость)
    ctx.fillStyle = '#10141a';
    ctx.beginPath();
    ctx.moveTo(-10, 7);
    ctx.lineTo(-15, 22);
    ctx.lineTo(-6, 25);
    ctx.quadraticCurveTo(-1, 17, -4, 7);
    ctx.closePath();
    ctx.fill();

    // 4. Усиленная режущая кромка (болт-накладка из износостойкой стали)
    ctx.strokeStyle = '#7f8a9c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-19.5, 26.5);
    ctx.lineTo(-10.5, 29.2);
    ctx.stroke();

    // 5. Кованые зубья (чётко в продолжение днища ковша, смотрят назад-влево)
    ctx.fillStyle = '#cfd6e0';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1;
    // Задний/второй зуб (слегка смещён вверх и вглубь для объёма)
    ctx.beginPath();
    ctx.moveTo(-18, 23.5);
    ctx.lineTo(-29, 21.5);
    ctx.lineTo(-19.5, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Передний основной зуб
    ctx.beginPath();
    ctx.moveTo(-19.5, 25);
    ctx.lineTo(-32, 24.5);
    ctx.lineTo(-20, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Полоса жёлтой краски на верхней части щёчки и усиленные проушины (крепление к рукояти)
    ctx.fillStyle = '#f2b705';
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-10, -5, 22, 10, 3);
    ctx.fill();
    ctx.stroke();

    // Пальцы шарниров (основной палец рукояти + палец тяги)
    ctx.fillStyle = '#161a21';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfd6e0';
    ctx.beginPath();
    ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#161a21';
    ctx.beginPath();
    ctx.arc(bucketCylRodLocal.x, bucketCylRodLocal.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfd6e0';
    ctx.beginPath();
    ctx.arc(bucketCylRodLocal.x, bucketCylRodLocal.y, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#161a21';
    ctx.beginPath();
    ctx.arc(10, -2, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // ковш
    ctx.restore(); // рукоять
    ctx.restore(); // стрела
    ctx.restore(); // платформа
    ctx.restore(); // экскаватор

    // Спавним брутальный выхлоп, густую пыль, щебень и редкие искры из-под траков
    if (isDriving && dt > 0) {
      const exhaustLocal = localToParent(-56, -60, 0, -37 + bob, pitch);
      if (Math.random() < dt * 18) {
        spawnExhaust(x + exhaustLocal.x * scale, y + exhaustLocal.y * scale);
      }
      if (Math.random() < dt * 52) {
        spawnDust(x - 62 * scale, groundY, 2);
      }
      if (Math.random() < dt * 22) {
        spawnDust(x + (Math.random() - 0.5) * 90 * scale, groundY, 1);
      }
    }
  }

  function startDrive() {
    resize();
    treadMarks = [];
    particles = [];
    exhaust = [];
    exc.x = -520;
    exc.speed = Math.max(260, Math.min(420, width * 0.28));
    exc.lastMarkX = -999;
    isDriving = true;
    if (statusEl) statusEl.textContent = 'Экскаватор на ходу — освободите полосу';
    updateAudioLevel(0.09);

    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    ctx.clearRect(0, 0, width, height);

    let shakeX = 0;
    let shakeY = 0;

    if (isDriving) {
      exc.x += exc.speed * dt;
      exc.trackPhase += exc.speed * dt;
      exc.bobPhase += dt * 19;

      const scale = width < 580 ? 1.25 : width < 820 ? 1.55 : 1.9;

      // Лёгкая вибрация только внутренней сцены (границы блока стоят мёртво)
      const onScreen = exc.x > -180 * scale && exc.x < width + 180 * scale;
      if (onScreen) {
        shakeX = (Math.random() - 0.5) * 1.1;
        shakeY = (Math.random() - 0.5) * 1.8;
      }

      // Оставляем чёткие отпечатки стальных траков на грунте
      const markX = exc.x - 62 * scale;
      const markStep = 13.6 * scale;
      if (markX > -20 && markX - exc.lastMarkX >= markStep) {
        treadMarks.push({ x: markX, alpha: 0.92 });
        exc.lastMarkX = markX;
      }

      // Постоянный зацикленный проезд с мягким затуханием старых следов
      if (exc.x > width + 320 * scale) {
        exc.x = -320 * scale;
        exc.lastMarkX = -999;
      }

      // Плавное затухание старых отпечатков гусениц, чтобы полоса не забивалась
      for (let i = treadMarks.length - 1; i >= 0; i--) {
        treadMarks[i].alpha -= dt * 0.06;
        if (treadMarks[i].alpha <= 0.02) {
          treadMarks.splice(i, 1);
        }
      }
    }

    // Обновление частиц
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravel || p.spark) p.vy += 320 * dt;
    }

    for (let i = exhaust.length - 1; i >= 0; i--) {
      const p = exhaust[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        exhaust.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    drawRoadAndTracks();
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawParticles();
    if (isDriving) {
      drawExcavator(exc.x, groundY, dt);
    }
    ctx.restore();

    if (isDriving || particles.length > 0 || exhaust.length > 0) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  window.addEventListener('resize', () => {
    resize();
    if (!isDriving) {
      ctx.clearRect(0, 0, width, height);
      drawRoadAndTracks();
    }
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', startDrive);
  }

  resize();
  drawRoadAndTracks();

  if (!reducedMotion) {
    setTimeout(startDrive, 450);
  } else {
    // Статичное отображение для пользователей с reduced motion
    drawExcavator(width * 0.5, groundY, 0);
  }
})();
