'use strict';
// Rotina diária: UMA ilha que se transforma continuamente (sem páginas, setas ou dependência de voz).
// Toda a coreografia é um roteiro assíncrono sobre um relógio pausável (daily-flow.js).
// Dados reais: Open-Meteo/MET Norway (clima), Agência Brasil (notícias), tarefas locais e Spotify local.
(() => {
  const flow = window.NexoDailyFlow;
  const el = id => document.getElementById(id);
  const panel = el('daily-panel'), island = el('dy-island'), clip = el('dy-clip');
  const DEFAULT_CITY = 'Criciúma, Santa Catarina';
  const SCENE = { clock: 'clock', map: 'location', weather: 'weather', tasks: 'tasks', news: 'news', summary: 'summary', music: 'music' };
  const SHOW = { boot: ['bar'], clock: ['clock'], map: ['scan'], weather: ['weather'], city: ['city'], tasks: ['tasks'], news: ['news'], summary: ['summary'], music: ['music'] };
  let active = false, run = 0, clock = null, city = DEFAULT_CITY, auto = true, built = false, hit = true, musicTimer = null, progressTimer = null;
  let voiceMode = 'local', speed=1;
  try{const v=Number(localStorage.getItem('nexo.dailySpeed'));if([.8,1,1.35].includes(v))speed=v;}catch{}
  try { city = localStorage.getItem('nexo.dailyCity') || city; const m = localStorage.getItem('nexo.dailyVoiceMode'); if (['local', 'windows'].includes(m)) voiceMode = m; } catch {}

  const L = {}; // camadas
  function h(tag, cls, text, parent) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = String(text);
    if (parent) parent.append(n);
    return n;
  }
  function link(label, action, parent, title) {
    const b = h('button', 'dy-link', label, parent);
    b.type = 'button'; if (title) b.title = title;
    b.addEventListener('click', () => Promise.resolve().then(action).catch(() => {}));
    return b;
  }
  const outcome = fn => Promise.resolve().then(fn).then(data => ({ data }), error => ({ error }));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = text => { if (L.live) L.live.textContent = text; };

  // ---------- esqueleto (criado uma única vez) ----------
  function build() {
    if (built) return; built = true;
    L.map = h('div', 'dy-map', undefined, clip); L.map.setAttribute('aria-hidden', 'true');
    L.beam = h('i', 'dy-beam', undefined, clip); L.beam.setAttribute('aria-hidden', 'true');
    const sky = h('div', 'dy-sky', undefined, clip); sky.setAttribute('aria-hidden', 'true');
    for (const c of ['sk-orb', 'sk-rays', 'sk-cloud a', 'sk-cloud b', 'sk-rain', 'sk-snow', 'sk-flash', 'sk-stars', 'sk-moon']) h('i', c, undefined, sky);
    for (const name of ['bar', 'clock', 'scan', 'weather', 'tasks', 'news', 'summary', 'music', 'city']) {
      L[name] = h('div', 'dy-layer dy-' + name, undefined, clip); L[name].setAttribute('aria-hidden', 'true');
    }
    L.live = h('div', 'dy-sr', undefined, clip); L.live.setAttribute('role', 'status'); L.live.setAttribute('aria-live', 'polite');
  }
  // O robô da barra compacta só existe durante a abertura (evita animações infinitas ocultas).
  function paintBar() {
    L.bar.replaceChildren();
    const robot = el('robot')?.cloneNode(true);
    if (robot) { robot.removeAttribute('id'); robot.replaceChildren(cloneArt()); robot.dataset.mood = 'happy'; robot.dataset.play = 'none'; L.bar.append(robot); }
    h('b', '', 'NEXO', L.bar);
  }

  function phase(name) {
    const phaseRun=run;
    island.dataset.phase = name;
    const on = SHOW[name] || [];
    for (const key of Object.keys(SHOW).flatMap(k => SHOW[k]).filter((v, i, a) => a.indexOf(v) === i)) {
      const shown = on.includes(key);
      L[key].classList.toggle('on', shown);
      L[key].setAttribute('aria-hidden', String(!shown)); L[key].inert=!shown;
    }
    if (SCENE[name]) Promise.resolve(window.nexo.dailyLayout(SCENE[name], reduced())).catch(() => {});
    // Libera o que ficou invisível (SVG animado do mapa e robô) depois do fade, para não consumir CPU.
    if (!['map', 'weather', 'city'].includes(name)) setTimeout(() => { if(active&&run===phaseRun&&island.dataset.phase===name)L.map.replaceChildren(); }, 1000);
    if (name !== 'boot') setTimeout(() => { if(active&&run===phaseRun&&island.dataset.phase!=='boot')L.bar.replaceChildren(); }, 1000);
    // Camadas dinâmicas que saíram de cena são esvaziadas (os ícones SVG animados não podem continuar rodando ocultos).
    // Durante a edição da cidade a camada anterior é preservada para o botão "Voltar".
    if (name !== 'city') setTimeout(() => {
      if(!active||run!==phaseRun)return;const current=island.dataset.phase;if(current==='city')return;
      for (const k of ['scan', 'weather', 'tasks', 'news', 'summary']) if (!(SHOW[current] || []).includes(k)) L[k].replaceChildren();
    }, 1100);
  }

  // ---------- ícone climático animado (SVG, sem imagens externas) ----------
  function weatherIcon(where, weather) {
    where.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const n = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };
    const svg = mk('svg', { viewBox: '0 0 100 100', class: 'wx-motion', 'aria-hidden': 'true' });
    const theme = flow.skyTheme(weather.code, weather.isDay), night = weather.isDay === false;
    const sun = (parent, transform = '') => { const g = mk('g', { transform }); const rays = mk('g', { class: 'wx-rays', stroke: '#eab84e', 'stroke-width': 4, 'stroke-linecap': 'round' }); rays.append(mk('path', { d: 'M50 8v13 M50 79v13 M8 50h13 M79 50h13 M20 20l9 9 M71 71l9 9 M20 80l9-9 M71 29l9-9' })); g.append(rays, mk('circle', { class: 'wx-sun', cx: 50, cy: 50, r: 24, fill: '#efc15b' })); parent.append(g); };
    const moon = parent => parent.append(mk('path', { d: 'M56 13A35 35 0 1 0 83 72A32 32 0 0 1 56 13Z', fill: '#c9c1e0' }), mk('path', { class: 'wx-star', d: 'M79 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z', fill: '#e3d8f5' }));
    if (theme === 'sun') sun(svg);
    else if (theme === 'night' && (weather.code === 0 || weather.code === 1)) moon(svg);
    else if (['cloud', 'rain', 'storm', 'snow', 'night'].includes(theme)) {
      const partly = weather.code === 1 || weather.code === 2;
      if (partly) { const sky = mk('g', { transform: 'translate(-9 -12) scale(.8)' }); if (night) moon(sky); else sun(sky); svg.append(sky); }
      const cloud = mk('g', { class: 'wx-cloud' });
      cloud.append(mk('path', { d: 'M23 63C6 63 8 42 25 40C26 19 57 17 68 35C91 29 101 63 77 63Z', fill: theme === 'storm' ? '#969ab0' : '#bfc5d2' }));
      if (partly) { const g = mk('g', { transform: 'translate(11 17) scale(.84)' }); g.append(cloud); svg.append(g); } else svg.append(cloud);
      if (['rain', 'storm', 'snow'].includes(theme)) for (let i = 0; i < 4; i++) { const x = 25 + i * 16; svg.append(theme === 'snow' ? mk('circle', { class: 'wx-drop wx-d' + i, cx: x, cy: 70, r: 3, fill: '#dce3f3' }) : mk('path', { class: 'wx-drop wx-d' + i, d: `M${x} 68l-5 10`, stroke: '#83b7e6', 'stroke-width': 4, 'stroke-linecap': 'round' })); }
      if (theme === 'storm') svg.append(mk('path', { class: 'wx-bolt', d: 'M52 48L35 74H51L42 96L70 64H54L65 48Z', fill: '#f2cb69' }));
    } else svg.append(mk('circle', { cx: 50, cy: 50, r: 6, fill: '#aaa' }));
    where.append(svg);
  }

  // ---------- fases ----------
  function renderClock() {
    const n = new Date(), c = L.clock; c.replaceChildren();
    const dial = h('div', 'dy-dial', undefined, c); dial.setAttribute('aria-hidden', 'true');
    h('i', 'h', undefined, dial); h('i', 'm', undefined, dial); h('i', 'c', undefined, dial);
    dial.style.setProperty('--ha', ((n.getHours() % 12) * 30 + n.getMinutes() / 2) + 'deg');
    dial.style.setProperty('--ma', (n.getMinutes() * 6) + 'deg');
    const copy = h('div', '', undefined, c);
    const weekday = n.toLocaleDateString('pt-BR', { weekday: 'long' }), time = n.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    h('p', 'dy-kicker', weekday.toUpperCase(), copy);
    h('div', 'dy-time', time, copy);
    h('div', 'dy-muted', n.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }), copy);
    live(flow.greeting(n) + '. Agora são ' + time + '.');
  }

  const isDefaultCity = () => city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() === 'criciuma, santa catarina';

  async function mapPhase(c, data) {
    // Coordenadas: padrão (Criciúma) imediatas; demais via geocodificação, sem travar a rotina.
    let lat = isDefaultCity() ? -28.68 : null, lon = isDefaultCity() ? -49.37 : null, name = city;
    if (lat === null) {
      const r = await c.until(data.location, 900);
      if (r?.data) { lat = r.data.latitude; lon = r.data.longitude; name = r.data.name + (r.data.admin1 ? ', ' + r.data.admin1 : ''); }
    }
    const located = Number.isFinite(lat) && Number.isFinite(lon);
    L.map.replaceChildren();
    L.scan.replaceChildren();
    const card = h('div', 'dy-scan-card', undefined, L.scan);
    const kicker = h('p', 'dy-kicker', 'ESCANEANDO LOCALIZAÇÃO', card), title = h('strong', '', name, card), coords = h('div', 'dy-muted', located ? Math.abs(lat).toFixed(2) + '° ' + (lat < 0 ? 'S' : 'N') + ' · ' + Math.abs(lon).toFixed(2) + '° ' + (lon < 0 ? 'O' : 'L') : 'Coordenadas indisponíveis · confira a cidade', card);
    h('div', 'dy-muted', 'Mapa esquemático (Natural Earth) · varredura ilustrativa · sem GPS', card);
    window.NexoDailyMap.renderMap(L.map, lat, lon, { zoom: true, animate: true, reduced: reduced() });
    L.beam.classList.remove('run');
    phase('map');
    live('Localizando ' + name + '.');
    await c.sleep(900);
    void L.beam.offsetWidth; L.beam.classList.add('run');
    kicker.textContent = 'VARREDURA METEOROLÓGICA';
    await c.sleep(3000);
    kicker.textContent = located ? 'LOCALIZAÇÃO IDENTIFICADA' : 'LOCALIZAÇÃO INDISPONÍVEL';
    if (located) { try { localStorage.setItem('nexo.dailyCity', city); } catch {} }
    // A ilha permanece no mapa enquanto a previsão é montada.
    link('Alterar cidade', () => editCity(), card);
    coords.textContent = located ? 'Localização identificada · consultando previsão…' : 'Localização indisponível · consultando previsão…';
    await c.sleep(850);
    const result = await c.until(data.weather, 9000);
    if (result === 'timeout' || !result) { coords.textContent = 'A previsão está demorando. A rotina continua.'; await c.sleep(1200); return null; }
    if (result.error) {
      coords.textContent = 'Previsão indisponível agora. A rotina continua.';
      link('Tentar novamente', () => start(true), card);
      await c.sleep(2600); return null;
    }
    L.beam.classList.remove('run');
    if(!located&&Number.isFinite(result.data?.latitude)&&Number.isFinite(result.data?.longitude)){L.map.replaceChildren();window.NexoDailyMap.renderMap(L.map,result.data.latitude,result.data.longitude,{zoom:true,animate:false,reduced:reduced()});}
    return result.data;
  }

  async function weatherPhase(c, w) {
    const root = L.weather; root.replaceChildren();
    const top = h('div', 'dy-wx-top', undefined, root), now = h('div', 'dy-wx-now', undefined, top);
    weatherIcon(h('span', 'dy-wx-icon', undefined, now), w);
    const value = h('div', '', undefined, now);
    h('div', 'dy-temp', w.temp + '°', value); h('span', 'dy-wx-label', w.label, value);
    const place = h('div', 'dy-wx-place', undefined, top); h('strong', '', w.city, place);
    const lim = [w.min !== null && w.min !== undefined ? 'Mín. ' + w.min + '°' : null, w.max !== null && w.max !== undefined ? 'Máx. ' + w.max + '°' : null].filter(Boolean).join(' · ');
    if (lim) h('span', 'dy-muted', lim, place);
    if (Number.isFinite(w.feels)) h('span', 'dy-muted', 'Sensação ' + w.feels + '°', place);
    const hours = Array.isArray(w.hours) ? w.hours.slice(0, 5) : [];
    const peak = flow.rainPeak(hours), nowI = flow.nowIndex(w);
    const rainLine = h('span', 'dy-rain-line', peak >= 0 ? 'Chuva até ' + hours[peak].rain + '% nas próximas horas' : hours.some(h=>Number.isFinite(h.rain)) ? 'Sem chuva prevista nas horas consultadas' : 'Chance de chuva indisponível', place);
    const row = h('div', 'dy-hours', undefined, root), cards = [];
    row.style.setProperty('--hour-count',String(Math.max(1,hours.length)));
    function reveal(hr) {
      const card = h('div', 'dy-hour', undefined, row);
      h('span', '', hr.time, card); weatherIcon(h('b', '', undefined, card), hr); h('strong', '', hr.temp + '°', card);
      h('small', '', Number.isFinite(hr.rain) ? hr.rain + '%' : '—', card);
      const bar = h('span', 'bar', undefined, card); const fill = h('i', '', undefined, bar); card.style.setProperty('--rain', String(Number.isFinite(hr.rain) ? hr.rain / 100 : 0));
      void fill;
      card.setAttribute('aria-label', hr.time + ', ' + hr.label + ', ' + hr.temp + ' graus' + (Number.isFinite(hr.rain) ? ', ' + hr.rain + '% de chuva' : ''));
      cards.push(card);
      // Force initial style to be committed before starting the entrance transition.
      void card.offsetWidth; if(!c.cancelled&&card.isConnected)card.classList.add('in');
    }
    const foot = h('div', 'dy-foot', undefined, root);
    h('span', '', w.stale ? 'Salvo · ' + w.ageMinutes + ' min atrás' : w.forecastOnly ? 'Previsão estimada' : 'Atualizado ' + String(w.time || '').slice(11), foot);
    link(w.provider === 'met' ? 'MET Norway' : 'Open-Meteo', () => window.nexo.dailySource(w.provider === 'met' ? 'met' : 'weather'), foot, 'Abrir a fonte dos dados');
    link('CC BY 4.0', () => window.nexo.dailySource('license'), foot, 'Licença dos dados');
    link('Cidade', () => editCity(), foot, 'Alterar a cidade');
    const caption=h('div','dy-caption',w.stale?'Última previsão disponível':w.forecastOnly?'Previsão estimada':'Previsão para as próximas horas',root);
    const baseSky = flow.skyTheme(w.code, w.isDay);
    island.dataset.sky = baseSky;
    phase('weather');
    live('Clima em ' + w.city + ': ' + w.temp + ' graus, ' + w.label + '.');
    await c.sleep(500); top.classList.add('in');
    await c.sleep(900);
    for (const hr of hours) { reveal(hr); await c.sleep(740); }
    foot.classList.add('in');
    await c.sleep(1000);
    const mark=(i,cls,ms=1800)=>cards.forEach((card,j)=>{for(const k of ['hl','now','rain'])card.classList.toggle(k,k===cls&&j===i);if(j===i){card.style.setProperty('--focus-ms',Math.round(ms*speed)+'ms');card.classList.remove('focus-line');void card.offsetWidth;card.classList.add('focus-line');}else card.classList.remove('focus-line');});
    const describe=hr=>hr.time+' · '+hr.label+' · '+hr.temp+'°C'+(Number.isFinite(hr.rain)?' · '+hr.rain+'% de chuva':'');
    for (let i = 0; i < hours.length; i++) { mark(i,'hl'); caption.textContent=describe(hours[i]); island.dataset.sky=flow.skyTheme(hours[i].code,hours[i].isDay); await c.sleep(1800); }
    if (nowI >= 0) { mark(nowI,'now',2200);caption.textContent='Horário atual: '+describe(hours[nowI]);island.dataset.sky=baseSky;await c.sleep(2200); }
    if (peak >= 0) { mark(peak,'rain',3000);island.dataset.sky=flow.skyTheme(hours[peak].code,hours[peak].isDay);caption.textContent='Maior chance de chuva: '+hours[peak].time+' · '+hours[peak].rain+'%';rainLine.classList.add('emphasis');live(caption.textContent);await c.sleep(3000); }
    mark(-1, ''); island.dataset.sky = baseSky;
    await c.sleep(300);
  }

  async function tasksPhase(c, data) {
    const r = await c.until(data.tasks, 4000), root = L.tasks; root.replaceChildren();
    const list = Array.isArray(r?.data) ? r.data.filter(t => !t.done) : null;
    h('p', 'dy-kicker', 'SEU DIA', root);
    if (!list) { h('div', 'dy-strong', 'Tarefas indisponíveis agora', root); phase('tasks'); await c.sleep(2200); return; }
    h('div', 'dy-strong', list.length ? list.length + (list.length === 1 ? ' tarefa pendente' : ' tarefas pendentes') : 'Tudo em dia!', root);
    const rows = list.slice(0, 4).map(t => { const row = h('div', 'dy-row', undefined, root); h('i', '', undefined, row); h('span', '', t.text, row); return row; });
    if (list.length > 4) h('div', 'dy-muted', '+' + (list.length - 4) + ' no painel de tarefas', root);
    if (!list.length) h('div', 'dy-muted', 'Nenhuma tarefa pendente no NEXO.', root);
    link('Ver tarefas ↗', async () => { show('tasks'); applyPresence(await window.nexo.expand(true)); }, root);
    phase('tasks'); live(list.length ? list.length + ' tarefas pendentes.' : 'Nenhuma tarefa pendente.');
    await c.sleep(500);
    for (const row of rows) { row.classList.add('in'); await c.sleep(260); }
    await c.sleep(2500);
  }

  async function newsPhase(c, data) {
    const r = await c.until(data.news, 9000);
    const items = Array.isArray(r?.data) ? r.data.slice(0, 2) : [];
    const root = L.news; root.replaceChildren();
    h('p', 'dy-kicker', 'AGÊNCIA BRASIL', root);
    if (!items.length) {
      h('div', 'dy-strong', 'Notícias indisponíveis agora', root);
      link('Tentar novamente', () => { data.news = outcome(() => window.nexo.dailyNews()); return start(true); }, root);
      phase('news'); await c.sleep(2400); return [];
    }
    const title = h('p', 'dy-news-feature', '', root), desc = h('p', 'dy-news-desc', '', root);
    const actions = h('div', '', undefined, root); let current = 0;
    link('Ler notícia ↗', () => window.nexo.dailyArticle(items[current].url), actions);
    const grid = h('div', 'dy-news-grid', undefined, root), cards = items.map(n => { const b = h('div', 'dy-news-card', undefined, grid); h('strong', '', n.title, b); return b; });
    phase('news');
    for (let i = 0; i < items.length; i++) {
      current = i; title.textContent = items[i].title; desc.textContent = items[i].description || 'Manchete publicada pela Agência Brasil.';
      cards.forEach((b, j) => b.classList.toggle('hl', i === j)); live(items[i].title);
      await c.sleep(4300);
    }
    return items;
  }

  async function summaryPhase(c, items) {
    if (!items.length) return;
    const root = L.summary; root.replaceChildren();
    h('p', 'dy-kicker', 'RESUMO DE HOJE', root);
    h('div', 'dy-strong', items.length + (items.length === 1 ? ' notícia para você' : ' notícias para você'), root);
    const rows = items.map(n => { const row = h('div', 'dy-row', undefined, root); h('i', '', undefined, row); h('span', '', n.title, row); return row; });
    link('Ver fonte ↗', () => window.nexo.dailySource('news'), root);
    phase('summary');
    await c.sleep(450); for (const row of rows) { row.classList.add('in'); await c.sleep(260); }
    await c.sleep(2200);
  }

  // One player DOM per visit; updates never restart its entrance animation.
  const media=window.NexoIslandMedia;
  let dailyPlayer=null;
  const current=token=>active&&run===token&&island.dataset.phase==='music';
  const add=h;
  function button(text,action,where,cls){const b=h('button',cls,text,where);b.type='button';b.addEventListener('click',()=>Promise.resolve().then(action).catch(e=>{if(dailyPlayer&&current(dailyPlayer.token))dailyPlayer.info.textContent=errorText(e);}));return b;}
  function paintDailyPlayer(){
    const p=dailyPlayer;if(!p||!current(p.token)||!p.s.isConnected)return;
    const m=musicSnapshot,state=media.playback(m,musicCheckedAt),t=media.timeline(m,musicCheckedAt),connected=m?.connected===true;
    p.s.dataset.playback=state;media.equalizer(p.eq,state);
    const d=new Date();p.date.textContent=d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'});p.clock.textContent=d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    p.title.textContent=connected?(m.title||'Faixa não informada'):'Nenhuma faixa disponível';p.artist.textContent=connected?(m.artist||'Artista não informado'):'Abra o Spotify desktop';p.album.textContent=connected?(m.album||''):'Controle local';
    const art=connected&&m.artwork;if(art){if(p.image.getAttribute('src')!==art)p.image.src=art;p.image.hidden=false;p.placeholder.hidden=true;}else{p.image.removeAttribute('src');p.image.hidden=true;p.placeholder.hidden=false;}
    p.state.textContent=state==='unknown'&&connected?'Estado indisponível':connected?(musicStates[m.status]||musicStates.Unknown):musicPending?'Consultando Spotify…':'Sem sessão ativa';
    p.elapsed.textContent=t?media.format(t.position):'—:—';p.remaining.textContent=t?'−'+media.format(t.remaining):'—:—';p.fill.style.transform='scaleX('+(t?t.fraction:0)+')';p.progress.setAttribute('aria-valuetext',t?media.format(t.position)+' de '+media.format(t.duration):'Tempo indisponível');if(t)p.progress.setAttribute('aria-valuenow',String(Math.round(t.fraction*100)));else p.progress.removeAttribute('aria-valuenow');
    const action=state==='playing'?'pause':'play';p.primary.dataset.action=action;p.primary.textContent=action==='pause'?'Ⅱ':'▶';p.primary.title=action==='pause'?'Pausar':'Retomar';p.primary.setAttribute('aria-label',p.primary.title);p.primary.disabled=musicPending||!connected||(!m.controls?.[action]&&!(m.controls?.toggle&&['playing','paused'].includes(state)));p.previous.disabled=musicPending||!connected||m.controls?.previous!==true;p.next.disabled=musicPending||!connected||m.controls?.next!==true;p.refresh.disabled=musicPending;
  }
  async function playerAction(action,quiet=false){const p=dailyPlayer;if(!p||!current(p.token)||musicPending)return;if(action==='primary'){action=p.primary.dataset.action;if(!musicSnapshot?.controls?.[action]&&musicSnapshot?.controls?.toggle)action='toggle';}try{if(!quiet)p.info.textContent='';await executeMusic(action);if(dailyPlayer===p&&current(p.token))p.info.textContent='';}catch(e){if(dailyPlayer===p&&current(p.token))p.info.textContent=errorText(e);}finally{paintDailyPlayer();}}
  function renderPlayer(token){
    const s=L.music;s.replaceChildren();s.classList.add('island-player');s.dataset.playback='disconnected';
    const head=add('div','island-player-head',undefined,s),dot=add('span','island-player-dot',undefined,head);dot.setAttribute('aria-hidden','true');const date=add('span','island-player-date','',head),clock=add('strong','island-player-clock','',head),eq=add('span','playback-eq island-player-eq',undefined,head);eq.setAttribute('role','img');for(let i=0;i<5;i++)add('i','',undefined,eq);
    const row=add('div','island-player-track',undefined,s),cover=add('div','island-player-cover',undefined,row),image=add('img','daily-cover',undefined,cover);image.alt='Capa do álbum';image.hidden=true;const placeholder=add('span','island-player-placeholder','♫',cover),details=add('div','island-player-copy',undefined,row),title=add('strong','island-player-title','',details),artist=add('span','island-player-artist','',details),album=add('small','island-player-album','',details);
    const time=add('div','island-player-timeline',undefined,s),elapsed=add('span','player-time','—:—',time),progress=add('div','island-player-progress',undefined,time);progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Progresso da faixa');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');const fill=add('i','',undefined,progress),remaining=add('span','player-time','—:—',time);
    const actions=add('div','island-player-actions',undefined,s),controls=add('div','island-player-controls',undefined,actions);
    const transport=(text,action,label)=>{const b=button(text,()=>playerAction(action),controls,'island-player-button'+(action==='primary'?' primary':''));b.title=label;b.setAttribute('aria-label',label);return b;};
    const previous=transport('⏮','previous','Faixa anterior'),primary=transport('▶','primary','Retomar'),next=transport('⏭','next','Próxima faixa');
    const tools=add('div','island-player-tools',undefined,actions),open=button('Spotify ↗',()=>window.nexo.mediaOpen(),tools,'island-player-tool'),refresh=button('↻',()=>playerAction('status'),tools,'island-player-tool');refresh.setAttribute('aria-label','Atualizar faixa');refresh.title='Atualizar faixa';
    const bottom=add('div','island-player-bottom',undefined,s),state=add('span','island-player-state','',bottom),info=add('span','island-player-info','',bottom);info.setAttribute('role','status');
    dailyPlayer={token,s,date,clock,eq,image,placeholder,title,artist,album,elapsed,remaining,progress,fill,previous,primary,next,refresh,state,info};paintDailyPlayer();
  }
  async function musicPhase(c){
    phase('music');renderPlayer(run);
    if(!musicPending)await c.until(playerAction('status',true),8000);
    if(c.cancelled||!active)return;
    progressTimer=setInterval(()=>{if(active&&island.dataset.phase==='music'&&!document.hidden&&presenceVisible){paintDailyPlayer();}},1000);
    musicTimer=setInterval(()=>{if(active&&island.dataset.phase==='music'&&!document.hidden&&presenceVisible&&!musicPending&&Date.now()-musicLastRead>=10000)playerAction('status',true);},2500);
    live('Resumo concluído.');
  }
  // ---------- cidade ----------
  function editCity() {
    if (!active || !clock) return;
    const back = island.dataset.phase, wasAuto = auto;
    clock.pause(); island.dataset.paused='true';el('daily-auto').disabled=true;
    const root = L.city; root.replaceChildren();
    h('p', 'dy-kicker', 'SUA CIDADE', root); h('div', 'dy-muted', 'Informe cidade e estado por extenso. Não usamos GPS.', root);
    const form = h('form', '', undefined, root), input = h('input', '', undefined, form); input.value = city; input.maxLength = 100; input.placeholder = DEFAULT_CITY; input.setAttribute('aria-label', 'Cidade e estado');
    const ok = h('button', '', 'Consultar', form); ok.type = 'submit';
    link('Voltar', () => { phase(back);el('daily-auto').disabled=false;if (wasAuto) { clock.resume(); island.dataset.paused = 'false'; } }, root);
    form.onsubmit = e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; city = v; try { localStorage.setItem('nexo.dailyCity', city); } catch {} start(true); };
    phase('city'); input.focus();
  }

  // ---------- roteiro ----------
  function stop() {
    run++; clearInterval(musicTimer); clearInterval(progressTimer); musicTimer = progressTimer = null;
    if (clock) clock.cancel(); clock = null; dailyPlayer=null;
  }
  async function start(skipIntro = false) {
    stop(); build();
    const token=run, c=clock=flow.createClock({speed});
    auto=true;el('daily-auto').disabled=false;syncControls(); island.dataset.paused = 'false'; island.dataset.sky = 'neutral';
    // Dados reais carregados em paralelo, antes de serem necessários; falha nunca interrompe a rotina.
    const data = {
      weather: outcome(() => window.nexo.dailyWeather(city)),
      location: outcome(() => window.nexo.dailyLocation(city)),
      news: outcome(() => window.nexo.dailyNews()),
      tasks: outcome(() => window.nexo.readTasks())
    };
    const guard = async fn => { try { return await fn(); } catch (e) { if (e instanceof flow.Cancelled) throw e; console.warn('Daily', e); return undefined; } };
    try {
      if (!skipIntro) { paintBar(); phase('boot'); await c.sleep(reduced()?150:2700);renderClock();phase('clock');await c.sleep(5000); }
      const w = await guard(() => mapPhase(c, data));
      if (w) await guard(() => weatherPhase(c, w));
      island.dataset.sky = 'neutral';
      await guard(() => tasksPhase(c, data));
      const items = (await guard(() => newsPhase(c, data))) || [];
      await guard(() => summaryPhase(c, items));
      await guard(() => musicPhase(c));
    } catch (e) { if (!(e instanceof flow.Cancelled)) console.warn('Daily', e); }
    if (token !== run) return;
  }

  function syncControls() {
    const a = el('daily-auto');
    a.textContent = auto ? 'Ⅱ' : '▶';
    a.title = auto ? 'Pausar rotina' : 'Retomar rotina';
    a.setAttribute('aria-label', a.title); a.setAttribute('aria-pressed', String(auto));
  }
  function toggleAuto() {
    if (!clock) return; auto = !auto;
    if (auto) clock.resume(); else clock.pause();
    island.dataset.paused = String(!auto); syncControls();
  }
  const closeDaily = () => window.nexo.expand(false).then(applyPresence).catch(() => {});

  // ---------- área clicável: o resto da janela transparente deixa o clique passar ----------
  function setHit(value) {
    if(value===hit)return;hit=value;Promise.resolve(window.nexo.dailyHit(value)).then(ok=>{if(ok===false)hit=true;}).catch(()=>{hit=true;});
  }
  document.addEventListener('pointermove', e => { if (active) setHit(!!(e.target.closest && e.target.closest('.dy-island'))); }, { passive: true });
  document.addEventListener('keydown', e => { if (active && e.key === 'Escape') closeDaily(); });

  function onPresence(showing) {
    if (showing === active) return; active = showing;
    if(showing){hit=true;Promise.resolve(window.nexo.dailyHit(true)).catch(()=>{});start(false);}
    else { stop(); setHit(true); if (built) { for (const k of ['clock', 'scan', 'weather', 'tasks', 'news', 'summary', 'music', 'city']) L[k].replaceChildren(); L.map.replaceChildren();L.bar.replaceChildren(); } island.dataset.phase = 'boot'; dailyPlayer=null; }
  }

  el('daily-auto').onclick = toggleAuto;
  el('daily-close').onclick = closeDaily;
  el('daily-dashboard').onclick = () => window.nexo.expand(true).then(applyPresence).catch(() => {});
  const voiceSelect = el('daily-voice-mode');
  if (voiceSelect) {
    voiceSelect.value = voiceMode;
    voiceSelect.onchange = () => { voiceMode = voiceSelect.value; try { localStorage.setItem('nexo.dailyVoiceMode', voiceMode); } catch {} el('daily-voice-choice').textContent = 'Preferência salva. A narração da rotina continua desativada: a rotina é visual e não depende de voz.'; };
  }
  const speedSelect=el('daily-speed');if(speedSelect){speedSelect.value=String(speed);speedSelect.onchange=()=>{const v=Number(speedSelect.value);if([.8,1,1.35].includes(v)){speed=v;try{localStorage.setItem('nexo.dailySpeed',String(v));}catch{}}};}
  window.NexoDaily={onPresence,mediaPaint:paintDailyPlayer};
  syncControls();
  if(dailyMode&&presenceVisible)onPresence(true);
})();
