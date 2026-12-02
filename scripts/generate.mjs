#!/usr/bin/env node
// Генератор SVG-панелей для профиля Dizel69. Node 20+, без зависимостей.
//
//   node scripts/generate.mjs           # перегенерировать assets/*-dark.svg и *-light.svg
//   GITHUB_TOKEN=... node scripts/generate.mjs   # (необязательно) выше лимиты API
//
// Всё, что можно захотеть поправить руками (тексты, стек, стойка, плитки проектов),
// лежит в блоке CONFIG прямо ниже. Живые данные нужны только для activity-*.svg:
// если GitHub API недоступен, а старый файл уже есть, он остаётся как был.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(HERE, '..', 'assets');

// ======================================================================= CONFIG
const USER = 'Dizel69';
const HANDLE = 'dizel';
const HOST = 'vps';
const TZ = 'Europe/Moscow';

const TERMINAL = [
  { cmd: 'whoami', out: [[['Dizel', 'b'], [', DevOps & Infrastructure Engineer', 't']]] },
  { cmd: 'cat education.txt', out: [[['магистратура ТвГУ', 't']]] },
  { cmd: 'echo $COUNTRY', out: [[['Россия', 't']]] },
  { cmd: 'ls focus/', out: [[['automation/', 'dir'], ['  monitoring/', 'dir'], ['  services/', 'dir'], ['  applied-ml/', 'dir']]] },
];

// Стойка: один блок = один юнит (снимок `docker ps` на VPS: 16 контейнеров).
// Карточек в юните может быть 3, 4 или 6, ширина подстроится сама.
const RACK = {
  title: 'Личный VPS и инфраструктура',
  sub: 'self-hosted  ·  Docker  ·  Caddy  ·  Prometheus + Grafana + Loki',
  legend: '16 контейнеров в работе (снимок docker ps, не live-мониторинг)',
  note: 'редактируется в scripts/generate.mjs',
  units: [
    { name: 'VPS HOST / EDGE', l1: 'Docker  ·  Caddy 2  ·  PostgreSQL 15', l2: 'HTTPS reverse proxy  ·  16 контейнеров',
      cards: [['Docker', '16 контейнеров'], ['Caddy 2', 'HTTPS proxy'], ['PostgreSQL', 'версия 15']] },
    { name: 'APPS', l1: 'University_Telegram_Sheduler  ·  openGym', l2: 'Telegram-расписание (4) и трекер (2)',
      cards: [['bot', 'tvsu'], ['backend', 'tvsu'], ['frontend', 'tvsu'], ['worker', 'tvsu'], ['web', 'opengym'], ['api', 'opengym']] },
    { name: 'OBSERVABILITY', l1: 'Prometheus  ·  Grafana  ·  Loki  ·  Fluent Bit', l2: 'метрики, логи и дашборды',
      cards: [['Prometheus', 'metrics'], ['Grafana', 'dashboards'], ['Loki', 'logs'], ['Fluent Bit', 'log shipper']] },
    { name: 'EXPORTERS', l1: 'cAdvisor  ·  node  ·  blackbox  ·  postgres', l2: 'метрики контейнеров, хоста, HTTP и БД',
      cards: [['cAdvisor', 'containers'], ['node', 'exporter'], ['blackbox', 'exporter'], ['postgres', 'exporter']] },
  ],
};

// Стек: две колонки, YAML. Значения справа можно менять как угодно.
const STACK = {
  file: '~/dizel/stack.yaml',
  left: [
    ['infra_and_iac', [['linux', 'daily driver'], ['docker', 'compose up'], ['kubernetes', 'k8s'],
      ['ansible', 'roles & playbooks'], ['terraform', 'infra as code'], ['nginx', 'reverse proxy']]],
    ['monitoring', [['zabbix', 'agents & triggers'], ['prometheus', 'metrics'], ['grafana', 'dashboards']]],
  ],
  right: [
    ['languages', [['python', 'основной'], ['go', 'сервисы'], ['c_cpp', 'учёба, ТвГУ'],
      ['bash', 'автоматизация'], ['matlab', 'численные методы']]],
    ['tools_and_ml', [['git', 'every day'], ['github_actions', 'CI/CD'], ['postgresql', 'данные'],
      ['pytorch', 'прикладной ML'], ['react', 'UI'], ['vscode', 'редактор']]],
  ],
};

const TILES = [
  { repo: 'microservice-anomaly-monitor', art: 'anomaly',
    desc: 'ML-мониторинг микросервисов: ETL метрик Prometheus и Zabbix и поиск аномалий. Магистерская ВКР.',
    tags: ['Python', 'ETL', 'Isolation Forest'] },
  { repo: 'University_Telegram_Sheduler', art: 'scheduler',
    desc: 'Календарь расписания и домашки с напоминаниями в Telegram. Микросервисы в Docker, мониторинг через Prometheus и Grafana.',
    tags: ['FastAPI', 'React', 'Docker'] },
  { repo: 'ansible-zabbix-agent', art: 'ansible',
    desc: 'Ansible-проект для установки и удаления Zabbix Agent на Linux из локального tar.gz, без интернета на хостах.',
    tags: ['Ansible', 'Zabbix', 'systemd'] },
  { repo: 'Gym', art: 'gym',
    desc: 'Self-hosted трекер тренировок и веса: планы на неделю, 1300+ упражнений, вход по passkey. Запуск через docker compose.',
    tags: ['React', 'Node.js', 'Docker'] },
  { repo: 'Homemade_Plant_Humidity_Sensor', art: 'plant',
    desc: 'Автономный монитор влажности почвы для юкки на LILYGO T-Display-S3: экран, deep sleep, питание от LiPo.',
    tags: ['ESP32-S3', 'C++', 'PlatformIO'] },
  { repo: 'ECM_AND_Program', art: 'ecm',
    desc: 'Учебные лабы и проекты ТвГУ: архитектура ЭВМ, ОС, сети, базы данных, компиляторы, численные методы.',
    tags: ['C++', 'Python', 'Jupyter'] },
];

// ======================================================================= THEMES
const THEMES = {
  dark: {
    page: '#0d1117', surface: '#161b22', surface2: '#1c2128', border: '#30363d',
    text: '#e6edf3', muted: '#8b949e', faint: '#6e7681',
    green: '#3fb950', greenText: '#7ee787', blue: '#79c0ff', amber: '#ffa657', purple: '#d2a8ff', red: '#f85149',
    termBg: '#0b0f14', termBar: '#161b22',
    rackFrame: '#1b2129', rackUnit: '#202832', rackBay: '#151b23', rackBorder: '#36404d', screw: '#0d1117',
  },
  light: {
    page: '#ffffff', surface: '#f6f8fa', surface2: '#eaeef2', border: '#d0d7de',
    text: '#1f2328', muted: '#59636e', faint: '#8c959f',
    green: '#1a7f37', greenText: '#1a7f37', blue: '#0969da', amber: '#953800', purple: '#8250df', red: '#cf222e',
    termBg: '#ffffff', termBar: '#f6f8fa',
    rackFrame: '#eaeef2', rackUnit: '#f6f8fa', rackBay: '#ffffff', rackBorder: '#d0d7de', screw: '#afb8c1',
  },
};

// Системные шрифты: не встраиваем, чтобы кириллица работала везде, где SVG открывают.
const SANS = `Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,'Noto Sans','Liberation Sans',sans-serif`;
const MONO = `ui-monospace,'SF Mono',SFMono-Regular,'JetBrains Mono',Menlo,Consolas,'DejaVu Sans Mono','Liberation Mono',monospace`;
const CW = 0.6; // оценка ширины моно-символа (в em)

// ======================================================================= helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => Math.round(v * 100) / 100;

// --- анимации -------------------------------------------------------------
// Все движения сделаны на CSS (@keyframes внутри <style>): GitHub показывает SVG
// как <img>, и такие анимации там работают. Двигаем только opacity и transform,
// поэтому всё идёт на GPU. При prefers-reduced-motion анимации выключаются, и
// остаётся спокойная финальная картинка.
let ANIM = '', KN = 0;
const kf = (body) => { const name = 'k' + (++KN); ANIM += `@keyframes ${name}{${body}}`; return name; };
const anim = (name, dur, { delay = 0, timing = 'ease-in-out', fill = 'both', iter = 'infinite' } = {}) =>
  `animation:${name} ${dur}s ${timing} ${iter} ${fill};animation-delay:${delay}s`;
const pct = (v) => `${n(v * 100)}%`;
const REDUCED = `@media (prefers-reduced-motion:reduce){*{animation:none!important}.cover{display:none}}`;

function svgOpen(w, h, label, css = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><style>.m{font-family:${MONO}}.i{font-family:${SANS}}.tb{transform-box:fill-box;transform-origin:center}${css}/*ANIM*/</style>`;
}
function write(name, svg) {
  fs.mkdirSync(ASSETS, { recursive: true });
  const out = (svg + '</svg>').replace('/*ANIM*/', ANIM + REDUCED);
  ANIM = ''; KN = 0;
  fs.writeFileSync(path.join(ASSETS, name), out);
  console.log('  wrote', name);
}
function wrap(text, max) {
  const lines = []; let cur = '';
  for (const w of text.split(/\s+/)) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= max) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
const fmtDate = (d) => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(d); // YYYY-MM-DD
const fmtTime = (d) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.month} ${p.day} ${p.hour}:${p.minute}`;
};
const plural = (k, one, few, many) => { const a = k % 100, b = k % 10; return a >= 11 && a <= 14 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many; };

// ======================================================================= 1. terminal
// Печать команд: поверх строки лежит «шторка» цвета фона, которая по шагам
// (steps) сжимается вправо и открывает текст. Цикл 24 с, в конце плавное затухание.
function terminal(th) {
  const W = 1000, FS = 16, CWID = FS * CW, LH = 27, X = 28, T = 24;
  const prompt = `${HANDLE}@${HOST}:~$ `;
  const promptW = prompt.length * CWID;
  let y = 82, t = 0.7;
  const css = `text{font-family:${MONO};font-size:${FS}px}.cover{transform-box:fill-box;transform-origin:100% 50%}`;
  const spans = (segs) => segs.map(([s, k]) => {
    const fill = k === 'b' ? th.greenText : k === 'dir' ? th.blue : th.text;
    const w = (k === 'b' || k === 'dir') ? ' font-weight="700"' : '';
    return `<tspan fill="${fill}"${w}>${esc(s)}</tspan>`;
  }).join('');
  const promptSpans = `<tspan fill="${th.green}">${HANDLE}</tspan><tspan fill="${th.muted}">@</tspan><tspan fill="${th.blue}">${HOST}</tspan><tspan fill="${th.muted}">:</tspan><tspan fill="${th.purple}">~</tspan><tspan fill="${th.muted}">$ </tspan>`;
  // появление блока: 0 до t0, потом 1 до конца цикла, в самом конце затухание
  const appear = (t0, fade = 0.12) => anim(kf(`0%,${pct(t0 / T)}{opacity:0}${pct((t0 + fade) / T)},${pct(0.95)}{opacity:1}100%{opacity:0}`), T, { timing: 'linear' });
  let body = '';
  TERMINAL.forEach((item, idx) => {
    const typeStart = idx === 0 ? 0.8 : t;
    const steps = item.cmd.length, dur = steps * 0.07;
    body += `<g style="${appear(typeStart - 0.02, 0.05)}">`;
    body += `<text x="${X}" y="${y}" xml:space="preserve">${promptSpans}<tspan fill="${th.text}">${esc(item.cmd)}</tspan></text>`;
    const cw = steps * CWID + 14;
    const cov = kf(`0%,${pct(typeStart / T)}{transform:scaleX(1);animation-timing-function:steps(${steps},end)}${pct((typeStart + dur) / T)},100%{transform:scaleX(0)}`);
    body += `<rect class="cover" x="${n(X + promptW)}" y="${y - 20}" width="${n(cw)}" height="27" fill="${th.termBg}" style="${anim(cov, T, { timing: 'linear' })}"/></g>`;
    const outStart = typeStart + dur + 0.25;
    y += LH;
    item.out.forEach((segs) => {
      body += `<text x="${X}" y="${y}" xml:space="preserve" style="${appear(outStart, 0.2)}">${spans(segs)}</text>`;
      y += LH;
    });
    t = outStart + 0.7;
  });
  // последний prompt с мигающим курсором
  const blink = kf('0%,49%{fill-opacity:1}50%,100%{fill-opacity:0}');
  body += `<text x="${X}" y="${y}" xml:space="preserve" style="${appear(t, 0.1)}">${promptSpans}<tspan fill="${th.greenText}" style="animation:${blink} 1.1s steps(1,end) infinite">█</tspan></text>`;
  const H = y + 30;
  let s = svgOpen(W, H, 'Терминал: whoami — Dizel, DevOps & Infrastructure Engineer, магистратура ТвГУ, Россия', css);
  s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${th.termBg}" stroke="${th.border}"/>`;
  s += `<path d="M0.5 44V14.5A14 14 0 0 1 14.5 0.5H${W - 14.5}A14 14 0 0 1 ${W - 0.5} 14.5V44Z" fill="${th.termBar}" stroke="${th.border}"/>`;
  s += `<circle cx="26" cy="22" r="6" fill="#ff5f57"/><circle cx="46" cy="22" r="6" fill="#febc2e"/><circle cx="66" cy="22" r="6" fill="#28c840"/>`;
  s += `<text x="${W / 2}" y="27" text-anchor="middle" fill="${th.muted}" style="font-size:13px">${HANDLE}@${HOST}: ~ (bash)</text>`;
  return s + body;
}

// ======================================================================= 2. VPS rack
function rack(th) {
  const W = 1000, UH = 74, GAP = 8, FX = 34, FY = 76, PAD = 14;
  const nU = RACK.units.length;
  const FH = PAD * 2 + nU * UH + (nU - 1) * GAP;
  const H = FY + FH + 52;
  // мягкое «дыхание» светодиода: ореол пульсирует, сама точка слегка тускнеет
  const breathe = kf('0%,100%{opacity:1}50%{opacity:0.55}');
  const halo = kf('0%,100%{transform:scale(0.85);opacity:0.14}50%{transform:scale(1.25);opacity:0.32}');
  // «активность» на карточках: короткие вспышки в разном ритме
  const blinks = [
    kf('0%,100%{opacity:0.35}8%,14%{opacity:1}22%{opacity:0.35}55%{opacity:0.35}62%,66%{opacity:1}74%{opacity:0.35}'),
    kf('0%,100%{opacity:0.35}30%{opacity:0.35}36%,42%{opacity:1}50%{opacity:0.35}80%{opacity:0.35}86%,90%{opacity:1}96%{opacity:0.35}'),
    kf('0%,100%{opacity:0.35}15%{opacity:0.35}20%,24%{opacity:1}30%{opacity:0.35}65%{opacity:0.35}70%,78%{opacity:1}86%{opacity:0.35}'),
  ];
  let s = svgOpen(W, H, `${RACK.title}: ${RACK.units.map((u) => u.name).join(', ')}`);
  s += `<text class="i" x="60" y="40" font-size="22" font-weight="700" fill="${th.text}">${esc(RACK.title)}</text>`;
  s += `<text class="m" x="60" y="64" font-size="13" fill="${th.muted}">${esc(RACK.sub)}</text>`;
  s += `<rect x="${FX}" y="${FY}" width="932" height="${FH}" rx="10" fill="${th.rackFrame}" stroke="${th.rackBorder}"/>`;
  let blinkIdx = 0;
  RACK.units.forEach((u, i) => {
    const uy = FY + PAD + i * (UH + GAP);
    for (const sy of [uy + 14, uy + UH - 21]) {
      s += `<rect x="43.5" y="${sy}" width="7" height="7" rx="1.5" fill="${th.screw}"/><rect x="949.5" y="${sy}" width="7" height="7" rx="1.5" fill="${th.screw}"/>`;
    }
    s += `<rect x="60" y="${uy}" width="880" height="${UH}" rx="5" fill="${th.rackUnit}" stroke="${th.rackBorder}"/>`;
    const dur = n(3.4 + i * 0.45), delay = -n(i * 0.9);
    s += `<circle class="tb" cx="84" cy="${uy + 25}" r="8.5" fill="${th.green}" opacity="0.2" style="${anim(halo, dur, { delay })}"/>`;
    s += `<circle cx="84" cy="${uy + 25}" r="4.5" fill="${th.green}" style="${anim(breathe, dur, { delay })}"/>`;
    s += `<text class="m" x="102" y="${uy + 29}" font-size="12" font-weight="700" fill="${th.text}" letter-spacing="0.5">${esc(u.name)}</text>`;
    s += `<text class="m" x="102" y="${uy + 49}" font-size="11.5" fill="${th.muted}">${esc(u.l1)}</text>`;
    s += `<text class="i" x="102" y="${uy + 64}" font-size="11.5" fill="${th.faint}">${esc(u.l2)}</text>`;
    for (let v = 0; v < 6; v++) s += `<rect x="${456 + v * 9}" y="${uy + 14}" width="3" height="${UH - 28}" rx="1.5" fill="${th.rackBorder}" opacity="0.7"/>`;
    // карточки сервисов: 3, 4 или 6 штук делят ширину 380 поровну
    const k = u.cards.length, gap = k >= 6 ? 6 : 9, cw = (380 - (k - 1) * gap) / k;
    const fsName = k >= 6 ? 10 : k === 4 ? 11 : 11.5, fsSub = k >= 6 ? 8.5 : k === 4 ? 9 : 9.5;
    u.cards.forEach(([name, sub], c) => {
      const cx = 540 + c * (cw + gap), cy = uy + 10;
      s += `<rect x="${n(cx)}" y="${cy}" width="${n(cw)}" height="${UH - 20}" rx="4" fill="${th.rackBay}" stroke="${th.rackBorder}"/>`;
      const b = blinks[blinkIdx++ % 3], bd = n(5.5 + (blinkIdx % 4) * 0.7), bdl = -n((blinkIdx * 1.3) % 5);
      s += `<circle cx="${n(cx + 10)}" cy="${cy + 11}" r="2.6" fill="${th.green}" style="${anim(b, bd, { delay: bdl, timing: 'linear' })}"/>`;
      s += `<text class="m" x="${n(cx + cw / 2)}" y="${cy + 26}" text-anchor="middle" font-size="${fsName}" font-weight="700" fill="${th.text}">${esc(name)}</text>`;
      s += `<text class="m" x="${n(cx + cw / 2)}" y="${cy + 41}" text-anchor="middle" font-size="${fsSub}" fill="${th.muted}">${esc(sub)}</text>`;
    });
  });
  const ly = FY + FH + 28;
  s += `<circle cx="64" cy="${ly - 4}" r="4" fill="${th.green}"/><text class="m" x="76" y="${ly}" font-size="11.5" fill="${th.muted}">${esc(RACK.legend)}</text>`;
  s += `<text class="m" x="940" y="${ly}" text-anchor="end" font-size="11.5" fill="${th.faint}">${esc(RACK.note)}</text>`;
  return s;
}

// ======================================================================= 3. project tiles
const TW = 490, TH = 270;
function panel(th, x, y, w, h, bar = true) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${th.termBg}" stroke="${th.border}"/>`;
  if (bar) {
    s += `<path d="M${x} ${y + 20}V${y + 9}A9 9 0 0 1 ${x + 9} ${y}H${x + w - 9}A9 9 0 0 1 ${x + w} ${y + 9}V${y + 20}Z" fill="${th.termBar}" stroke="${th.border}"/>`;
    s += `<circle cx="${x + 12}" cy="${y + 10}" r="3" fill="#ff5f57"/><circle cx="${x + 22}" cy="${y + 10}" r="3" fill="#febc2e"/><circle cx="${x + 32}" cy="${y + 10}" r="3" fill="#28c840"/>`;
  }
  return s;
}
const mono = (x, y, size, fill, t, extra = '') => `<text class="m" x="${x}" y="${y}" font-size="${size}" fill="${fill}"${extra}>${esc(t)}</text>`;

const ART = {
  // график метрики: бегущая линия-сканер, аномалии пульсируют
  anomaly(th) {
    const x = 270, y = 84, w = 196, h = 122;
    let s = panel(th, x, y, w, h);
    s += mono(x + 44, y + 14, 9, th.muted, 'latency_p95');
    for (let g = 0; g < 4; g++) s += `<line x1="${x + 10}" y1="${y + 34 + g * 24}" x2="${x + w - 10}" y2="${y + 34 + g * 24}" stroke="${th.border}" stroke-dasharray="2 4"/>`;
    const ys = [78, 74, 80, 72, 76, 40, 78, 74, 70, 76, 80, 72, 30, 76, 74, 78, 73, 76];
    const pts = ys.map((v, i) => [x + 14 + i * (168 / (ys.length - 1)), y + 24 + (v - 20) * 1.0]);
    s += `<line x1="${x + 10}" y1="${y + 56}" x2="${x + w - 10}" y2="${y + 56}" stroke="${th.amber}" stroke-width="1" stroke-dasharray="5 3"/>`;
    // линия «рисуется» слева направо и держится, потом цикл повторяется
    const draw = kf('0%{stroke-dashoffset:1}45%,88%{stroke-dashoffset:0}100%{stroke-dashoffset:0;opacity:0}');
    s += `<polyline pathLength="1" points="${pts.map((p) => p.map(n).join(',')).join(' ')}" fill="none" stroke="${th.green}" stroke-width="1.8" stroke-linejoin="round" stroke-dasharray="1" style="${anim(draw, 7, { timing: 'ease-out' })}"/>`;
    const ring = kf('0%,100%{transform:scale(0.7);opacity:0.45}50%{transform:scale(1.5);opacity:0}');
    [5, 12].forEach((i, j) => {
      const cx = n(pts[i][0]), cy = n(pts[i][1]);
      const pop = kf(`0%,${[16, 34][j]}%{opacity:0}${[18, 36][j]}%,88%{opacity:1}100%{opacity:0}`);
      s += `<g style="${anim(pop, 7, { timing: 'linear' })}"><circle class="tb" cx="${cx}" cy="${cy}" r="8" fill="${th.red}" opacity="0.3" style="${anim(ring, 1.8, { delay: -j * 0.9 })}"/><circle cx="${cx}" cy="${cy}" r="3.4" fill="${th.red}"/></g>`;
    });
    s += mono(x + 12, y + h - 10, 9, th.red, '● anomaly');
    s += mono(x + w - 12, y + h - 10, 9, th.amber, 'threshold', ' text-anchor="end"');
    return s;
  },
  // диаграмма сервисов: по стрелкам бегут «пакеты»
  scheduler(th) {
    const x0 = 270, y0 = 88, bw = 60, bh = 25, cx = [x0, x0 + 68, x0 + 136];
    const box = (c, r, label, hl = false) => {
      const bx = cx[c], by = y0 + r * 40;
      return `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${th.termBg}" stroke="${hl ? th.green : th.border}"/>` +
        `<text class="m" x="${bx + bw / 2}" y="${by + 16}" text-anchor="middle" font-size="8.5" fill="${hl ? th.greenText : th.text}">${label}</text>`;
    };
    const arrow = (x1, y1, x2, y2) => {
      const a = Math.atan2(y2 - y1, x2 - x1), hx = 4.5;
      const p = (ang) => `${n(x2 - hx * Math.cos(a + ang))},${n(y2 - hx * Math.sin(a + ang))}`;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${th.muted}" stroke-width="1.3"/><polygon points="${x2},${y2} ${p(0.5)} ${p(-0.5)}" fill="${th.muted}"/>`;
    };
    const edges = [
      [x0 + bw, y0 + 12.5, cx[1] - 1, y0 + 12.5],
      [cx[1] + bw, y0 + 12.5, cx[2] - 1, y0 + 12.5],
      [cx[1] + bw / 2, y0 + 27, cx[1] + bw / 2, y0 + 39],
      [cx[1] + bw, y0 + 52.5, cx[2] - 1, y0 + 52.5],
      [cx[2] + bw / 2, y0 + 67, cx[2] + bw / 2, y0 + 79],
    ];
    let s = edges.map((e) => arrow(...e)).join('');
    s += box(0, 0, 'frontend') + box(1, 0, 'backend', true) + box(2, 0, 'postgres');
    s += box(1, 1, 'worker') + box(2, 1, 'bot');
    s += box(2, 2, 'telegram', true);
    s += mono(x0, y0 + 80 + 11, 9, th.faint, 'docker compose');
    s += mono(x0, y0 + 80 + 24, 9, th.faint, 'prom + grafana');
    // пакеты: цикл 4.8 с, рёбра загораются по очереди (запрос → API → bot → Telegram)
    const T = 4.8, slot = 0.14;
    edges.forEach((e, i) => {
      const start = [0, 0.2, 0.2, 0.42, 0.62][i];
      const dx = n(e[2] - e[0]), dy = n(e[3] - e[1]);
      const k = kf(`0%,${pct(start)}{transform:translate(0px,0px);opacity:0}${pct(start + 0.02)}{opacity:1}${pct(start + slot)}{transform:translate(${dx}px,${dy}px);opacity:1}${pct(start + slot + 0.02)},100%{transform:translate(${dx}px,${dy}px);opacity:0}`);
      s += `<circle cx="${e[0]}" cy="${e[1]}" r="2.6" fill="${th.greenText}" opacity="0" style="${anim(k, T, { timing: 'linear' })}"/>`;
    });
    // «Telegram» мягко подсвечивается в конце цепочки
    const glow = kf(`0%,70%{opacity:0}78%{opacity:0.6}92%,100%{opacity:0}`);
    s += `<rect x="${cx[2] - 1.5}" y="${y0 + 80 - 1.5}" width="${bw + 3}" height="${bh + 3}" rx="7.5" fill="none" stroke="${th.green}" stroke-width="2.5" opacity="0" style="${anim(glow, T, { timing: 'linear' })}"/>`;
    return s;
  },
  // консоль ansible: задачи появляются по очереди, потом сервис «active»
  ansible(th) {
    const x = 262, y = 88, w = 204, h = 112, T = 7;
    let s = panel(th, x, y, w, h);
    const ly = (i) => y + 38 + i * 15;
    const show = (t0) => anim(kf(`0%,${pct(t0 / T)}{opacity:0}${pct((t0 + 0.25) / T)},92%{opacity:1}100%{opacity:0}`), T, { timing: 'linear' });
    const L = (i, segs, t0) => `<text class="m" x="${x + 10}" y="${ly(i)}" font-size="9" xml:space="preserve" style="${show(t0)}">${segs.map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join('')}</text>`;
    const R = (i, t, c, t0) => `<text class="m" x="${x + w - 10}" y="${ly(i)}" text-anchor="end" font-size="9" fill="${c}" style="${show(t0)}">${esc(t)}</text>`;
    s += L(0, [['$ ', th.green], ['ansible-playbook install.yml', th.text]], 0.2);
    s += L(1, [['TASK [user]', th.muted]], 1.3) + R(1, 'ok', th.green, 1.3);
    s += L(2, [['TASK [unpack agent]', th.muted]], 2.2) + R(2, 'changed', th.amber, 2.2);
    s += L(3, [['TASK [systemd unit]', th.muted]], 3.1) + R(3, 'changed', th.amber, 3.1);
    s += `<rect x="${x + 8}" y="${ly(4) - 10}" width="${w - 16}" height="16" rx="4" fill="${th.green}" opacity="0.15" style="${show(4.2)}"/>`;
    s += L(4, [['', th.green]], 4.2);
    const pulse = kf('0%,100%{opacity:1}50%{opacity:0.35}');
    s += `<g style="${show(4.2)}"><circle cx="${x + 13}" cy="${ly(4) - 3}" r="2.6" fill="${th.green}" style="${anim(pulse, 1.6)}"/>` +
      `<text class="m" x="${x + 22}" y="${ly(4)}" font-size="9" fill="${th.greenText}">zabbix-agent: active</text></g>`;
    return s;
  },
  // телефон: график веса рисуется, START пульсирует, гантеля делает повторение
  gym(th) {
    const px = 338, py = 80, pw = 76, ph = 128;
    let s = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="13" fill="${th.termBg}" stroke="${th.border}" stroke-width="1.5"/>`;
    s += `<rect x="${px + 27}" y="${py + 5}" width="22" height="4" rx="2" fill="${th.border}"/>`;
    s += `<rect x="${px + 7}" y="${py + 14}" width="${pw - 14}" height="44" rx="6" fill="${th.termBar}" stroke="${th.border}"/>`;
    s += `<line x1="${px + 10}" y1="${py + 46}" x2="${px + pw - 10}" y2="${py + 46}" stroke="${th.amber}" stroke-dasharray="3 2" opacity="0.8"/>`;
    const draw = kf('0%{stroke-dashoffset:1}50%,90%{stroke-dashoffset:0}100%{stroke-dashoffset:0;opacity:0}');
    s += `<polyline pathLength="1" points="${px + 10},${py + 33} ${px + 22},${py + 36} ${px + 34},${py + 35} ${px + 46},${py + 42} ${px + 58},${py + 46} ${px + 66},${py + 51}" fill="none" stroke="${th.green}" stroke-width="1.7" stroke-linejoin="round" stroke-dasharray="1" style="${anim(draw, 6, { timing: 'ease-out' })}"/>`;
    s += mono(px + 11, py + 26, 7, th.muted, 'weight');
    const lv = [[0, 1, 2, 0, 3, 1, 0], [2, 3, 1, 0, 2, 3, 1], [0, 2, 3, 3, 1, 0, 2], [1, 0, 2, 1, 3, 2, 0]];
    const alpha = [0.25, 0.4, 0.7, 1];
    const tw = kf('0%,100%{opacity:1}50%{opacity:0.35}');
    let ci = 0;
    lv.forEach((row, r) => row.forEach((v, c) => {
      const twinkle = v >= 2 && (r * 7 + c) % 3 === 0;
      s += `<rect x="${px + 9 + c * 8.7}" y="${py + 66 + r * 9}" width="7" height="7" rx="1.6" fill="${v === 0 ? th.border : th.green}" fill-opacity="${alpha[v]}"${twinkle ? ` style="${anim(tw, n(2.2 + (ci++ % 4) * 0.5), { delay: -ci })}"` : ''}/>`;
    }));
    const btn = kf('0%,100%{transform:scale(1);opacity:0.9}50%{transform:scale(1.06);opacity:1}');
    s += `<g class="tb" style="${anim(btn, 2.4)}"><rect x="${px + 9}" y="${py + 106}" width="${pw - 18}" height="15" rx="7.5" fill="${th.green}"/>`;
    s += `<text class="m" x="${px + pw / 2}" y="${py + 116.5}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${th.page}">START</text></g>`;
    // гантеля: подъём вверх-вниз
    const gx = 276, gy = 146;
    const lift = kf('0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}');
    let d = `<rect x="${gx}" y="${gy - 2}" width="32" height="4" rx="2" fill="${th.muted}"/>`;
    for (const [dx, hh] of [[0, 20], [6, 28]]) d += `<rect x="${gx + dx - 2}" y="${gy - hh / 2}" width="5" height="${hh}" rx="2" fill="${th.green}"/>`;
    for (const [dx, hh] of [[26, 28], [32, 20]]) d += `<rect x="${gx + dx - 1}" y="${gy - hh / 2}" width="5" height="${hh}" rx="2" fill="${th.green}"/>`;
    s += `<g style="${anim(lift, 2.8)}">${d}</g>`;
    s += mono(gx - 4, gy + 30, 8.5, th.muted, '5×5  ·  PPL');
    return s;
  },
  // плата с экраном + юкка: листья покачиваются, провод «передаёт сигнал», влага пульсирует
  plant(th) {
    let s = '';
    const px = 292, py = 200;
    s += `<path d="M${px - 22} ${py - 28}h44l-6 30h-32z" fill="${th.surface2}" stroke="${th.border}"/>`;
    s += `<rect x="${px - 24}" y="${py - 32}" width="48" height="7" rx="2" fill="${th.surface2}" stroke="${th.border}"/>`;
    s += `<line x1="${px}" y1="${py - 32}" x2="${px}" y2="${py - 20}" stroke="${th.muted}"/>`;
    // волна влажности вокруг щупа в земле
    const wave = kf('0%{transform:scale(0.3);opacity:0.7}100%{transform:scale(1.6);opacity:0}');
    for (let j = 0; j < 2; j++) s += `<ellipse class="tb" cx="${px}" cy="${py - 14}" rx="12" ry="4" fill="none" stroke="${th.blue}" stroke-width="1.2" opacity="0" style="${anim(wave, 3, { delay: -j * 1.5, timing: 'ease-out' })}"/>`;
    const sway = kf('0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}');
    let leaves = '';
    for (const [dx, dy, c] of [[-34, -62, 0.8], [-22, -78, 1], [0, -90, 1], [22, -78, 1], [34, -62, 0.8], [-12, -70, 1], [12, -70, 1]]) {
      leaves += `<path d="M${px} ${py - 34}Q${px + dx * 0.45} ${py - 34 + dy * 0.45 - 6} ${px + dx} ${py - 34 + dy * 0.6}Q${px + dx * 0.4} ${py - 34 + dy * 0.4} ${px + 2} ${py - 33}Z" fill="${th.green}" opacity="${c * 0.85}"/>`;
    }
    s += `<g style="transform-box:view-box;transform-origin:${px}px ${py - 34}px;${anim(sway, 5)}">${leaves}</g>`;
    const flow = kf('0%{stroke-dashoffset:14}100%{stroke-dashoffset:0}');
    s += `<path d="M${px + 3} ${py - 22}C${px + 40} ${py - 6} ${px + 40} ${py + 6} ${px + 74} ${py - 8}" fill="none" stroke="${th.amber}" stroke-width="1.6" stroke-dasharray="4 3" style="${anim(flow, 1.2, { timing: 'linear' })}"/>`;
    const bx = 364, by = 86, bw = 98, bh = 122;
    s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="9" fill="${th.termBg}" stroke="${th.border}" stroke-width="1.5"/>`;
    s += `<rect x="${bx + 9}" y="${by + 11}" width="${bw - 18}" height="62" rx="5" fill="#05080c" stroke="${th.border}"/>`;
    s += `<text class="i" x="${bx + 20}" y="${by + 44}" font-size="18" font-weight="800" fill="#7ee787">42%</text>`;
    const okGlow = kf('0%,100%{opacity:0.2}50%{opacity:0.5}');
    s += `<rect x="${bx + 62}" y="${by + 25}" width="22" height="13" rx="6.5" fill="#3fb950" style="${anim(okGlow, 2.6)}"/><text class="m" x="${bx + 73}" y="${by + 35}" text-anchor="middle" font-size="8" font-weight="700" fill="#7ee787">OK</text>`;
    // индикатор влажности слегка «дышит» вокруг значения
    const bar = kf('0%,100%{transform:scaleX(1)}50%{transform:scaleX(0.9)}');
    s += `<rect x="${bx + 18}" y="${by + 56}" width="${bw - 36}" height="5" rx="2.5" fill="#1c2128"/>`;
    s += `<rect x="${bx + 18}" y="${by + 56}" width="${(bw - 36) * 0.42}" height="5" rx="2.5" fill="#3fb950" style="transform-box:fill-box;transform-origin:0 50%;${anim(bar, 3.2)}"/>`;
    s += mono(bx + bw / 2, by + 88, 7.5, th.muted, 'DRY  ←  OK  →  WET', ' text-anchor="middle"');
    s += `<circle cx="${bx + 20}" cy="${by + 104}" r="5.5" fill="${th.surface2}" stroke="${th.border}"/><circle cx="${bx + 78}" cy="${by + 104}" r="5.5" fill="${th.surface2}" stroke="${th.border}"/>`;
    const led = kf('0%,100%{opacity:0.25}12%,20%{opacity:1}32%{opacity:0.25}');
    s += `<circle cx="${bx + 78}" cy="${by + 104}" r="2.4" fill="${th.blue}" style="${anim(led, 2.4, { timing: 'linear' })}"/>`;
    s += `<rect x="${bx + 36}" y="${by + bh - 12}" width="26" height="7" rx="3.5" fill="${th.surface2}" stroke="${th.border}"/>`;
    s += mono(bx + bw / 2, by + 107, 7, th.faint, 'S3', ' text-anchor="middle"');
    return s;
  },
  // дерево папок: выделение ходит по строкам, мигает курсор
  ecm(th) {
    const x = 262, y = 88, w = 204, h = 112, T = 7.5;
    let s = panel(th, x, y, w, h);
    const dirs = ['ArchitectureECM/', 'OperationSystem/', 'ComputerNetwork/', 'DataBase/', 'RGR_4_sem/'];
    s += mono(x + 40, y + 14, 9, th.muted, 'ECM_AND_Program');
    const rowY = (i) => y + 38 + i * 14;
    // подсветка строки: по шагам спускается вниз и возвращается
    const hi = kf(`0%{transform:translateY(0px)}${[1, 2, 3, 4].map((i) => `${i * 20}%{transform:translateY(${i * 14}px)}`).join('')}100%{transform:translateY(0px)}`);
    s += `<rect x="${x + 6}" y="${rowY(0) - 10}" width="${w - 12}" height="13" rx="3" fill="${th.blue}" opacity="0.14" style="${anim(hi, T, { timing: 'steps(1,end)' })}"/>`;
    dirs.forEach((d, i) => {
      const yy = rowY(i);
      s += `<path d="M${x + 12} ${yy - 7}h4l1.5 2h6.5v7h-12z" fill="${th.blue}" opacity="0.85"/>`;
      s += mono(x + 30, yy, 9.5, i === 4 ? th.greenText : th.text, d);
    });
    const cur = kf('0%,49%{opacity:1}50%,100%{opacity:0}');
    s += `<rect x="${x + 98}" y="${rowY(4) - 8}" width="5" height="10" fill="${th.greenText}" style="${anim(cur, 1.1, { timing: 'steps(1,end)' })}"/>`;
    s += mono(x + w - 10, y + h - 8, 8, th.faint, '… и другие предметы', ' text-anchor="end"');
    return s;
  },
};

function tile(t, th) {
  const url = `${USER}/${t.repo}`;
  const label = `${t.repo}: ${t.desc}`;
  let s = svgOpen(TW, TH, label);
  s += `<rect x="0.5" y="0.5" width="${TW - 1}" height="${TH - 1}" rx="12" fill="${th.surface}" stroke="${th.border}"/>`;
  const tfs = Math.min(26, Math.floor((TW - 52) / (t.repo.length * 0.62)));
  s += `<text class="i" x="26" y="50" font-size="${tfs}" font-weight="800" fill="${th.text}" letter-spacing="-0.6">${esc(t.repo)}</text>`;
  s += `<text class="m" x="27" y="72" font-size="11.5" fill="${th.muted}">${esc(url)}</text>`;
  const lines = wrap(t.desc, 26);
  if (lines.length > 6) throw new Error(`tile ${t.repo}: description too long (${lines.length} lines)`);
  lines.forEach((l, i) => { s += `<text class="i" x="26" y="${106 + i * 20}" font-size="13.5" fill="${th.text}" opacity="0.92">${esc(l)}</text>`; });
  let cx = 26;
  for (const tag of t.tags) {
    const w = Math.round(tag.length * 12 * CW + 22);
    s += `<rect x="${cx}" y="${TH - 44}" width="${w}" height="24" rx="12" fill="none" stroke="${th.border}"/><text class="m" x="${cx + w / 2}" y="${TH - 28}" text-anchor="middle" font-size="12" fill="${th.muted}">${esc(tag)}</text>`;
    cx += w + 8;
  }
  s += `<text class="m" x="${TW - 24}" y="${TH - 27}" text-anchor="end" font-size="13" font-weight="700" fill="${th.greenText}">open →</text>`;
  s += ART[t.art](th);
  return s;
}

// ======================================================================= 4. stack
function stack(th) {
  const W = 1000, FS = 14, LH = 23, X1 = 24, X2 = 530;
  const colH = (g) => g.reduce((a, [, kv]) => a + (kv.length + 1) * LH, 0) + (g.length - 1) * LH * 0.6;
  const H = Math.round(76 + Math.max(colH(STACK.left), colH(STACK.right)) - LH + 32);
  let s = svgOpen(W, H, 'Стек: ' + [...STACK.left, ...STACK.right].map(([g, kv]) => `${g}: ${kv.map(([k]) => k).join(', ')}`).join('; '), `text{font-family:${MONO};font-size:${FS}px}`);
  s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${th.termBg}" stroke="${th.border}"/>`;
  s += `<text x="24" y="32" fill="${th.muted}" style="font-size:12px">${esc(STACK.file)}</text><line x1="0" y1="46" x2="${W}" y2="46" stroke="${th.border}"/>`;
  const col = (groups, X) => {
    let y = 76, o = '';
    groups.forEach(([g, kv], gi) => {
      o += `<text x="${X}" y="${y}" xml:space="preserve"><tspan fill="${th.blue}">${esc(g)}</tspan><tspan fill="${th.muted}">:</tspan></text>`;
      y += LH;
      kv.forEach(([k, v]) => {
        o += `<text x="${X + 22}" y="${y}" xml:space="preserve"><tspan fill="${th.greenText}">${esc(k)}</tspan><tspan fill="${th.muted}">: </tspan><tspan fill="${th.amber}">${esc(v)}</tspan></text>`;
        y += LH;
      });
      if (gi < groups.length - 1) y += LH * 0.6;
    });
    return o;
  };
  s += col(STACK.left, X1) + col(STACK.right, X2);
  s += `<line x1="500" y1="62" x2="500" y2="${H - 18}" stroke="${th.border}" stroke-dasharray="2 5"/>`;
  return s;
}

// ======================================================================= 5. activity log
async function api(pathAndQuery) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': `${USER}-profile` };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com/${pathAndQuery}`, { headers, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${pathAndQuery} -> ${r.status}`);
  return r.json();
}
async function fetchWeek() {
  const since = new Date(Date.now() - 7 * 864e5);
  const d = since.toISOString().slice(0, 10);
  const c = await api(`search/commits?q=${encodeURIComponent(`author:${USER} author-date:>=${d}`)}&sort=author-date&order=desc&per_page=100`);
  const commits = c.items.map((i) => ({
    date: new Date(i.commit.author.date), repo: i.repository.name,
    msg: i.commit.message.split('\n')[0].trim(),
  })).filter((i) => i.date >= since);
  let prs = 0;
  try { prs = (await api(`search/issues?q=${encodeURIComponent(`author:${USER} type:pr created:>=${d}`)}&per_page=1`)).total_count; } catch { /* optional */ }
  return { since, total: Math.max(c.total_count, commits.length), commits, prs, repos: [...new Set(commits.map((x) => x.repo))] };
}
const ellipsize = (s, max) => (s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s);

function activity(th, w) {
  const W = 1000, FS = 13, LH = 22, X = 24, MAX = 7;
  const cmd = `journalctl -u github-activity --since "7 days ago"`;
  const list = w.commits.slice(0, MAX);
  const rows = [];
  rows.push([[['$ ', th.green], [cmd, th.text]]]);
  if (list.length === 0) {
    rows.push([[['-- No entries --', th.muted]]]);
    rows.push([[['тихая неделя: коммиты, скорее всего, ушли в приватные репозитории', th.muted]]]);
  } else {
    rows.push([[['-- Logs begin at ' + fmtDate(w.since) + ', end at ' + fmtDate(new Date()) + ' --', th.faint]]]);
    for (const c of list) {
      const repoCol = 21; // колонка с названием репозитория
      rows.push([[[fmtTime(c.date) + '  ', th.muted], [HOST + ' ', th.blue], ['commit', th.greenText], ['  ' + ellipsize(c.repo, repoCol - 2).padEnd(repoCol - 2) + '  ', th.purple], [ellipsize(c.msg, 66), th.text]]]);
    }
    if (w.commits.length > list.length || w.total > list.length) {
      rows.push([[[(() => { const k = Math.max(w.total, w.commits.length) - list.length; return `… и ещё ${k} ${plural(k, 'коммит', 'коммита', 'коммитов')} за неделю`; })(), th.faint]]]);
    }
  }
  const sum = `${w.total} ${plural(w.total, 'коммит', 'коммита', 'коммитов')} · ${w.repos.length} ${plural(w.repos.length, 'репозиторий', 'репозитория', 'репозиториев')} · ${w.prs} PR за 7 дней`;
  rows.push([[['', th.text]]]);
  rows.push([[['$ ', th.green], [`echo "${sum}"`, th.text]]]);
  rows.push([[[sum, th.greenText]]]);
  rows.push([[['$ ', th.green]]]); // последняя строка: пустой prompt с мигающим курсором
  const H = 44 + 28 + (rows.length - 1) * LH + 26;
  const blink = kf('0%,49%{fill-opacity:1}50%,100%{fill-opacity:0}');
  const live = kf('0%,100%{opacity:1}50%{opacity:0.3}');
  const liveHalo = kf('0%,100%{transform:scale(0.8);opacity:0.15}50%{transform:scale(1.4);opacity:0.35}');
  let s = svgOpen(W, H, `Активность на GitHub за неделю: ${sum}`, `text{font-family:${MONO};font-size:${FS}px}`);
  s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${th.termBg}" stroke="${th.border}"/>`;
  s += `<path d="M0.5 44V14.5A14 14 0 0 1 14.5 0.5H${W - 14.5}A14 14 0 0 1 ${W - 0.5} 14.5V44Z" fill="${th.termBar}" stroke="${th.border}"/>`;
  s += `<circle cx="26" cy="22" r="6" fill="#ff5f57"/><circle cx="46" cy="22" r="6" fill="#febc2e"/><circle cx="66" cy="22" r="6" fill="#28c840"/>`;
  s += `<text x="${W / 2}" y="27" text-anchor="middle" fill="${th.muted}" style="font-size:13px">${HANDLE}@${HOST}: ~ (journalctl)</text>`;
  s += `<text x="${W - 24}" y="27" text-anchor="end" fill="${th.faint}" style="font-size:12px">${fmtDate(new Date())}</text>`;
  s += `<circle class="tb" cx="${W - 116}" cy="22.5" r="6" fill="${th.green}" style="${anim(liveHalo, 2.4)}"/><circle cx="${W - 116}" cy="22.5" r="3" fill="${th.green}" style="${anim(live, 2.4)}"/>`;
  rows.forEach((segsRow, i) => {
    const y = 44 + 28 + i * LH;
    const last = i === rows.length - 1;
    s += `<text x="${X}" y="${y}" xml:space="preserve">${segsRow[0].map(([t, c]) => `<tspan fill="${c}">${esc(t)}</tspan>`).join('')}${last ? `<tspan fill="${th.greenText}" style="animation:${blink} 1.1s steps(1,end) infinite">█</tspan>` : ''}</text>`;
  });
  return s;
}

// ======================================================================= main
async function main() {
  console.log('Generating SVGs into', ASSETS);
  for (const [mode, th] of Object.entries(THEMES)) {
    write(`terminal-${mode}.svg`, terminal(th));
    write(`vps-${mode}.svg`, rack(th));
    for (const t of TILES) write(`tile-${t.repo}-${mode}.svg`, tile(t, th));
    write(`stack-${mode}.svg`, stack(th));
  }
  let week;
  try {
    week = await fetchWeek();
    console.log(`  activity: ${week.total} commits, ${week.repos.length} repos, ${week.prs} PRs`);
  } catch (e) {
    console.warn('  activity: GitHub API failed:', e.message);
    if (fs.existsSync(path.join(ASSETS, 'activity-dark.svg'))) { console.warn('  keeping existing activity-*.svg'); return; }
    week = { since: new Date(Date.now() - 7 * 864e5), total: 0, commits: [], prs: 0, repos: [] };
  }
  for (const [mode, th] of Object.entries(THEMES)) write(`activity-${mode}.svg`, activity(th, week));
}
main().catch((e) => { console.error(e); process.exit(1); });
