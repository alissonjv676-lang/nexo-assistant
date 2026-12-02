'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { MODELS, validModel } = require('./ai');
const { validMode } = require('./presence');
const isRecord = v => !!v && typeof v === 'object' && !Array.isArray(v);
const invalid = () => { throw new Error('Formato de dados inválido.'); };
const defaults = () => ({ schemaVersion: 1, provider: 'local', models: { ...MODELS }, keys: {} });
function normalizeSettings(value) {
  if (!isRecord(value)) invalid();
  if (value.schemaVersion !== undefined && value.schemaVersion !== 1) {
    const err = new Error('Configurações de outra versão. Atualize o NEXO antes de continuar.');
    err.code = 'UNSUPPORTED_SCHEMA';
    throw err;
  }
  const out = defaults();
  for (const p of Object.keys(MODELS)) {
    const model = value.models?.[p];
    if (validModel(model) && (p !== 'gemini' || !model.includes('/'))) out.models[p] = model;
    const key = value.keys?.[p];
    // Only the encrypted DPAPI payload is accepted; never persist plaintext.
    if (typeof key === 'string' && key.length <= 8192 && /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(key) && key.length > 0) out.keys[p] = key;
  }
  if (Object.hasOwn(MODELS, value.provider) && out.keys[value.provider]) out.provider = value.provider;
  return out;
}
const core=require('./core-plus');
const validators = {
  'core-plus':core.normalize,
  'ai-settings': normalizeSettings,
  presence: v => isRecord(v) && validMode(v.mode) ? {mode:v.mode} : invalid(),
  notes: v => Array.isArray(v) && v.every(n => isRecord(n) && typeof n.text === 'string' && typeof n.date === 'string') ? v : invalid(),
  tasks: v => Array.isArray(v) && v.every(t => isRecord(t) && typeof t.id === 'string' && typeof t.text === 'string' && typeof t.done === 'boolean') ? v : invalid()
};
const initial = n => n === 'core-plus' ? core.defaults() : n === 'ai-settings' ? defaults() : n === 'presence' ? {mode:'smart'} : [];
function forBackup(n, v) {
  // Backups of settings deliberately omit credentials, including encrypted ones.
  return n === 'ai-settings' ? { ...v, provider: 'local', keys: {} } : v;
}
function createStore(dir, onRecovery = () => {}) {
  const location = n => {
    if (!Object.hasOwn(validators, n)) throw new Error('Armazenamento não autorizado.');
    return path.join(dir, n + '.json');
  };
  async function inspect(filename, normalize) {
    let raw;
    try { raw = await fs.readFile(filename, 'utf8'); }
    catch (e) { if (e.code === 'ENOENT') return { state: 'missing' }; throw e; }
    try {
      const original = JSON.parse(raw);
      return { state: 'valid', original, value: normalize(original) };
    } catch (e) {
      if (e.code === 'UNSUPPORTED_SCHEMA') throw e;
      return { state: 'invalid' };
    }
  }
  async function atomic(filename, value) {
    await fs.mkdir(dir, { recursive: true });
    const tmp = filename + '.' + randomUUID() + '.tmp';
    try {
      await fs.writeFile(tmp, JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' });
      await fs.rename(tmp, filename);
    } finally { await fs.rm(tmp, { force: true }).catch(() => {}); }
  }
  async function quarantine(filename) {
    await fs.rename(filename, filename + '.corrupt-' + randomUUID());
  }
  async function write(n, data) {
    const filename = location(n), normalize = validators[n];
    const value = normalize(data);
    const current = await inspect(filename, normalize);
    if (current.state === 'invalid') throw new Error('Arquivo danificado. Reabra o NEXO para tentar a recuperação.');
    if (current.state === 'valid') await atomic(filename + '.bak', forBackup(n, current.value));
    await atomic(filename, value);
    return value;
  }
  async function read(n) {
    const filename = location(n), normalize = validators[n];
    const current = await inspect(filename, normalize);
    if (current.state === 'valid') {
      if (JSON.stringify(current.original) !== JSON.stringify(current.value)) await write(n, current.value);
      return current.value;
    }
    const backup = await inspect(filename + '.bak', normalize);
    if (current.state === 'invalid') await quarantine(filename);
    if (backup.state === 'invalid') await quarantine(filename + '.bak');
    if (backup.state === 'valid') {
      const restored = forBackup(n, backup.value);
      await atomic(filename, restored);
      onRecovery(n, true);
      return restored;
    }
    if (current.state === 'invalid' || backup.state === 'invalid') onRecovery(n, false);
    return initial(n);
  }
  return { read, write };
}
module.exports = { createStore, defaults, normalizeSettings };
