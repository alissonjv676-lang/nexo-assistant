'use strict';
// A rotina usa uma única janela de tamanho fixo no topo da tela; a ilha se transforma por CSS.
// Isso evita redimensionar a janela nativa a cada quadro (principal causa de travamentos).
const STAGE = Object.freeze({ width: 720, height: 272 });
function stageBounds(area) {
  const width = Math.min(STAGE.width, Math.max(1, area.width - 12));
  const height = Math.min(STAGE.height, Math.max(1, area.height - 8));
  return { x: Math.round(area.x + (area.width - width) / 2), y: area.y, width, height };
}

// Estado da rotina no processo main: etapa atual (usada para decidir o que pode ir à nuvem) e
// área clicável. O renderer só pode enviar nomes de etapa válidos e booleanos.
function createStageControl({ isActive, setIgnoreMouse, validScene }) {
  let scene = '';
  return {
    get scene() { return scene; },
    reset() { scene = ''; },
    markScene(name, reducedMotion) {
      if (!validScene(name) || typeof reducedMotion !== 'boolean') throw Error('Etapa inválida.');
      if (!isActive()) return false;
      scene = name; return true;
    },
    setHit(hit) {
      if (typeof hit !== 'boolean') throw Error('Valor inválido.');
      if (!isActive()) return false;
      try { setIgnoreMouse(!hit); } catch { return false; }
      return true;
    }
  };
}
module.exports = { STAGE, stageBounds, createStageControl };
