'use strict';
// Lógica pura da rotina diária: tema do clima, escolha de destaques e relógio de coreografia
// com pausa/cancelamento. Sem DOM e sem rede, para ser testável fora do Electron.
(() => {
  class Cancelled extends Error {}

  const RAIN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);
  const SNOW = new Set([71, 73, 75, 77, 85, 86]);
  const STORM = new Set([95, 96, 99]);

  // Tema visual do céu a partir do código WMO e de dia/noite informados pela fonte.
  function skyTheme(code, isDay) {
    if (STORM.has(code)) return 'storm';
    if (RAIN.has(code)) return 'rain';
    if (SNOW.has(code)) return 'snow';
    if (isDay === false) return 'night';
    if (code === 0 || code === 1) return 'sun';
    if (code === 2 || code === 3 || code === 45 || code === 48) return 'cloud';
    return 'neutral';
  }

  function greeting(date) {
    const h = date.getHours();
    return h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  // Índice do card que representa a hora atual (somente quando a previsão é ao vivo).
  function nowIndex(weather) {
    if (!weather || weather.stale || weather.forecastOnly || !Array.isArray(weather.hours)) return -1;
    const hour = String(weather.time || '').slice(11, 13) + ':00';
    return weather.hours.findIndex(h => h.time === hour);
  }

  // Hora com maior chance de chuva (> 0); -1 se não houver dado.
  function rainPeak(hours) {
    let best = -1;
    (hours || []).forEach((h, i) => {
      if (Number.isFinite(h.rain) && h.rain > 0 && (best < 0 || h.rain > hours[best].rain)) best = i;
    });
    return best;
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  // Relógio da coreografia: sleep() pausável e cancelável. Pausar congela o tempo restante.
  function createClock({ setT = setTimeout, clearT = clearTimeout, now = Date.now, speed=1 } = {}) {
    const waiting = new Set();
    let paused = false, cancelled = false;
    function arm(w) { w.at = now(); w.t = setT(() => { waiting.delete(w); w.resolve(); }, w.remaining); }
    function sleep(ms) {
      if (cancelled) return Promise.reject(new Cancelled());
      return new Promise((resolve, reject) => {
        const w = { remaining: Math.max(0, ms * ([.8,1,1.35].includes(speed)?speed:1)), resolve, reject, t: null, at: 0 };
        waiting.add(w);
        if (!paused) arm(w);
      });
    }
    // Espera a promessa, no máximo ms (tempo pausável). Falha da promessa não interrompe.
    function until(promise, ms) {
      if (cancelled) return Promise.reject(new Cancelled());
      return new Promise((resolve, reject) => {
        const w = { remaining: Math.max(0, ms), resolve: () => resolve('timeout'), reject, t: null, at: 0 };
        waiting.add(w);
        if (!paused) arm(w);
        Promise.resolve(promise).then(v => finish(v), () => finish(undefined));
        function finish(v) { if (!waiting.has(w)) return; clearT(w.t); if(paused){w.settled=true;w.value=v;w.finish=resolve;return;} waiting.delete(w);resolve(v); }
      });
    }
    function pause() {
      if (paused||cancelled) return;
      paused = true;
      for (const w of waiting) { clearT(w.t); w.remaining = Math.max(0, w.remaining - (now() - w.at)); }
    }
    function resume() {
      if (!paused||cancelled) return;
      paused = false;
      for(const w of waiting){if(w.settled){waiting.delete(w);w.finish(w.value);}else arm(w);}
    }
    function cancel() {
      cancelled = true;
      for (const w of waiting) { clearT(w.t); w.reject(new Cancelled()); }
      waiting.clear();
    }
    return { sleep, until, pause, resume, cancel, get paused() { return paused; }, get cancelled() { return cancelled; } };
  }

  const api = { Cancelled, skyTheme, greeting, nowIndex, rainPeak, clamp, createClock };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.NexoDailyFlow = api;
})();
