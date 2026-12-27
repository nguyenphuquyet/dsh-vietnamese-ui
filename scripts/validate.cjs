#!/usr/bin/env node
'use strict';

/**
 * Offline validation for the Vietnamese interface bundle.
 *
 * Checks translation completeness, placeholders, formatting, bundled metadata,
 * and that client.js really registers every dictionary with DSH's locale API.
 *
 * Usage: node scripts/validate.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8');
const readJson = (...parts) => JSON.parse(read(...parts));

const en = readJson('i18n', 'en.json');
const vi = readJson('i18n', 'vi.json');
const metadataEn = readJson('i18n', 'meta.en.json');
const metadataVi = readJson('i18n', 'meta.vi.json');
const manifest = readJson('package.json');
const errors = [];
const warnings = [];
let checkedStrings = 0;

function report(list, label) {
  if (list.length === 0) return;
  console.error(`${label} (${list.length}):`);
  for (const item of list.slice(0, 80)) console.error(`  - ${item}`);
  if (list.length > 80) console.error(`  ... and ${list.length - 80} more`);
}

function tokenList(value, pattern) {
  return [...value.matchAll(pattern)].map((match) => match[0]);
}

const tokenRules = [
  ['placeholder', /\{\{[^{}]+\}\}|\{[A-Za-z_$][\w$.-]*\}|%[sd]/g],
  ['inline code', /`[^`\n]+`/g],
  ['URL', /https?:\/\/[^\s)"'<>]+/g],
  ['slash command', /(?:^|\s)\/[a-z][\w-]*/g],
  ['HTML tag', /<\/?[a-z][^>]*>/gi],
];

function compareMultiset(source, target, label, ns, key) {
  for (const [name, rule] of tokenRules) {
    const a = tokenList(source, rule).map((x) => x.trim()).sort();
    const b = tokenList(target, rule).map((x) => x.trim()).sort();
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      errors.push(`${ns} :: ${key}: ${name} differs: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    }
  }
}

// 1. Translation catalog coverage and safety.
const enNamespaces = Object.keys(en).sort();
const viNamespaces = Object.keys(vi).sort();
if (JSON.stringify(enNamespaces) !== JSON.stringify(viNamespaces)) {
  errors.push('Namespace sets differ between i18n/en.json and i18n/vi.json');
}
const forbidden = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B\uFEFF]/;
for (const ns of enNamespaces) {
  const source = en[ns];
  const target = vi[ns] || {};
  const sourceKeys = Object.keys(source).sort();
  const targetKeys = Object.keys(target).sort();
  if (JSON.stringify(sourceKeys) !== JSON.stringify(targetKeys)) {
    const missing = sourceKeys.filter((key) => !(key in target));
    const extra = targetKeys.filter((key) => !(key in source));
    if (missing.length) errors.push(`${ns}: missing ${missing.length} keys: ${missing.slice(0, 8).join(', ')}`);
    if (extra.length) errors.push(`${ns}: unexpected ${extra.length} keys: ${extra.slice(0, 8).join(', ')}`);
  }
  for (const key of Object.keys(source)) {
    if (!(key in target)) continue;
    const a = source[key];
    const b = target[key];
    checkedStrings += 1;
    if (typeof b !== 'string') { errors.push(`${ns} :: ${key}: translation is not a string`); continue; }
    if (a.trim().length === 0) {
      // A few layout keys are deliberately empty or a single separator space.
      if (b !== a) errors.push(`${ns} :: ${key}: separator value changed: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    } else if (b.trim().length === 0) {
      errors.push(`${ns} :: ${key}: empty translation`);
    }
    const sourceBoundary = a !== a.trim();
    const targetBoundary = b !== b.trim();
    if (sourceBoundary !== targetBoundary) {
      warnings.push(`${ns} :: ${key}: boundary whitespace changed: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    }
    if (forbidden.test(b)) errors.push(`${ns} :: ${key}: invisible/control character in translation`);
    if (forbidden.test(a)) warnings.push(`${ns} :: ${key}: English source contains an invisible/control character`);
    compareMultiset(a, b, 'token', ns, key);
    // Count newlines as structural when the source has them.
    const aLines = (a.match(/\n/g) || []).length;
    const bLines = (b.match(/\n/g) || []).length;
    if (aLines !== bLines) warnings.push(`${ns} :: ${key}: newline count changed (${aLines} -> ${bLines})`);
    // Identical sentences often mean an untranslated string. Brand and code-only
    // strings legitimately stay identical, so this is a review warning.
    if (a === b && /[A-Za-z]{3,}\s+[A-Za-z]{3,}/.test(a) && !/^[{\[(`]/.test(a)) {
      warnings.push(`${ns} :: ${key}: unchanged English sentence: ${JSON.stringify(a).slice(0, 110)}`);
    }
  }
}

// 2. Metadata and packaging resources.
const locales = {};
for (const locale of ['en', 'vi']) {
  const meta = readJson('locale', `${locale}.json`);
  if (!meta.meta || typeof meta.meta.title !== 'string' || typeof meta.meta.description !== 'string') {
    errors.push(`locale/${locale}.json: missing meta.title or meta.description`);
  } else {
    locales[locale] = meta.meta;
  }
}
if (!manifest.engines || typeof manifest.engines.dsh !== 'string') errors.push('package.json: engines.dsh is missing');
if (!manifest.dsh || !manifest.dsh.bundle || !manifest.dsh.bundle.patch) errors.push('package.json: dsh.bundle.patch is missing');
if (!manifest.dsh || !manifest.dsh.client) errors.push('package.json: dsh.client is missing');
const metaKeysEn = Object.keys(metadataEn).sort();
const metaKeysVi = Object.keys(metadataVi).sort();
if (JSON.stringify(metaKeysEn) !== JSON.stringify(metaKeysVi)) {
  errors.push('i18n/meta.en.json and i18n/meta.vi.json contain different metadata strings');
}
for (const key of metaKeysEn) {
  if (metadataEn[key] !== key) errors.push(`i18n/meta.en.json: expected identity mapping for ${JSON.stringify(key)}`);
  const value = metadataVi[key];
  if (typeof value !== 'string' || value.trim().length === 0) errors.push(`i18n/meta.vi.json: empty/non-string value for ${JSON.stringify(key)}`);
  else {
    if (forbidden.test(value)) errors.push(`i18n/meta.vi.json: invisible/control character for ${JSON.stringify(key)}`);
    if (value !== value.trim()) warnings.push(`i18n/meta.vi.json: boundary whitespace for ${JSON.stringify(key)}`);
  }
}
// Values that drive Intl, number grouping, TTS samples, and embedded viewers
// must follow Vietnamese conventions instead of inheriting English defaults.
const formatExpectations = [
  ['chat', 'number.groupSeparator', '.'],
  ['chat', 'clock.md', '{d}/{m}'],
  ['chat', 'clock.ymd', '{d}/{m}/{y}'],
  ['workspace', 'date.ymd', '{d}/{m}/{y}'],
  ['workspace', 'hover.created', 'Tạo lúc {time}'],
  ['schedule.catalog', 'time.locale', 'vi'],
  ['schedule.manager', 'time.locale', 'vi'],
  ['read-aloud', 'settings.sampleLanguage', 'vi'],
  ['settings.account', 'onboardingArtworkLocale', 'vi'],
  ['sidebarExcel', 'language', 'vi'],
];
for (const [ns, key, expected] of formatExpectations) {
  const actual = vi[ns]?.[key];
  if (actual !== expected) {
    errors.push(`i18n/vi.json: ${ns} :: ${key} should be ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
const requiredFiles = ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'README.md', 'locale/en.json', 'locale/vi.json', 'i18n/en.json', 'i18n/vi.json', 'i18n/meta.en.json', 'i18n/meta.vi.json'];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) errors.push(`Missing packaged file: ${file}`);
}
if (manifest.exports && manifest.exports['./package.json'] !== './package.json') {
  warnings.push('package.json: ./package.json export is not explicit');
}
const patch = read('cordis.patch.yml');
if (!patch.includes(manifest.name) || !patch.includes('id: vietnamese-ui')) errors.push('cordis.patch.yml: host row does not reference the package');

const icon = read('icon.svg');
if (Buffer.byteLength(icon) > 256 * 1024) errors.push('icon.svg exceeds 256 KiB');
if (/<script|<style|<text|<foreignObject|<image|on[a-z]+\s*=|animate|@import|url\(['"]?https?:/i.test(icon)) {
  errors.push('icon.svg contains disallowed active/external content');
}
if (!/viewBox="0 0 36 36"/.test(icon) || !icon.includes('<linearGradient')) warnings.push('icon.svg differs from the expected 36x36 theme-friendly artwork');

// 3. The client artifact registers and disposes every dictionary.
const clientCode = read('client.js');
let loaded;
const sandbox = {
  window: { __ModuleLoader__: { load(def) { loaded = def; } } },
  console: { warn() {} },
};
vm.createContext(sandbox);
vm.runInContext(clientCode, sandbox, { filename: 'client.js', timeout: 5000 });
if (!loaded) errors.push('client.js did not call window.__ModuleLoader__.load');
if (loaded && loaded.id !== manifest.name) errors.push(`client.js id ${loaded.id} does not match package name`);
if (loaded && typeof loaded.factory !== 'function') errors.push('client.js has no factory');
if (loaded) {
  const plugin = loaded.factory(() => { throw new Error('client.js must not require external modules'); });
  if (!Array.isArray(plugin.inject) || !plugin.inject.includes('locale')) errors.push("client.js plugin does not inject 'locale'");
  const langs = [];
  const registered = new Map();
  const effects = [];
  let activeLocale = 'vi';
  const localeService = {
    addLanguage(input) {
      langs.push(input);
      return () => { const at = langs.indexOf(input); if (at >= 0) langs.splice(at, 1); };
    },
    register(ns, locale, dict) {
      if (locale !== 'vi') throw new Error(`unexpected locale ${locale}`);
      if (registered.has(ns)) throw new Error(`duplicate namespace ${ns}`);
      registered.set(ns, dict);
      return () => registered.delete(ns);
    },
    getLocale() { return { active: activeLocale, locales: [], revision: 0 }; },
    resolveText(text) {
      if (typeof text === 'string') return text;
      return text.vi ?? text.en;
    },
  };
  const originalResolveText = localeService.resolveText;
  const ctx = {
    locale: localeService,
    effect(fn) { const cleanup = fn(); effects.push(cleanup); return cleanup; },
  };
  plugin.apply(ctx);
  try {
    assert.equal(JSON.stringify(langs), JSON.stringify([{ id: 'vi', label: 'Tiếng Việt', fallback: 'en' }]));
    assert.equal(registered.size, Object.keys(vi).length, 'registered namespace count');
    for (const ns of Object.keys(vi)) {
      assert.equal(JSON.stringify(registered.get(ns)), JSON.stringify(vi[ns]), `dictionary ${ns}`);
    }
    if (effects.length !== Object.keys(vi).length + 2) errors.push(`Expected ${Object.keys(vi).length + 2} owned effects, got ${effects.length}`);
    assert.notEqual(localeService.resolveText, originalResolveText, 'metadata resolver was not wrapped');
    for (const key of Object.keys(metadataVi).slice(0, 4)) {
      assert.equal(localeService.resolveText({ en: key }), metadataVi[key], `metadata ${JSON.stringify(key)}`);
    }
    assert.equal(localeService.resolveText({ en: 'Any string', vi: 'Bản dịch có sẵn' }), 'Bản dịch có sẵn');
    activeLocale = 'en';
    assert.equal(localeService.resolveText({ en: 'Voice input' }), 'Voice input', 'metadata override must be inactive outside vi');
    activeLocale = 'vi';
  } catch (error) {
    errors.push(`client runtime check failed: ${error.message}`);
  }
  for (const cleanup of effects.reverse()) { if (typeof cleanup === 'function') cleanup(); }
  if (langs.length !== 0 || registered.size !== 0) errors.push('client.js did not dispose its language and dictionaries');
  if (localeService.resolveText !== originalResolveText) errors.push('client.js did not restore the original resolveText method');

  // A future DSH release or another language pack may already own vi. The
  // plugin must not register the language twice, must keep the other pack's
  // dictionaries, and must remove only the namespaces it added.
  const existingNamespace = Object.keys(vi)[0];
  const existingDictionary = { owner: 'another language pack' };
  const duplicateRegistered = new Map([[existingNamespace, existingDictionary]]);
  const duplicateEffects = [];
  let duplicateAddCalls = 0;
  const duplicateLocale = {
    addLanguage() { duplicateAddCalls += 1; throw new Error('locale "vi" is already registered'); },
    register(ns, locale, dict) {
      if (locale !== 'vi') throw new Error(`unexpected locale ${locale}`);
      if (duplicateRegistered.has(ns)) throw new Error(`duplicate namespace ${ns}`);
      duplicateRegistered.set(ns, dict);
      return () => duplicateRegistered.delete(ns);
    },
    getLocale() {
      return { active: 'vi', locales: [{ id: 'en' }, { id: 'vi', label: 'Tiếng Việt', fallback: 'en' }], revision: 1 };
    },
    resolveText(text) {
      if (typeof text === 'string') return text;
      return text.vi ?? text.en;
    },
  };
  const duplicateOriginalResolveText = duplicateLocale.resolveText;
  const duplicateCtx = {
    locale: duplicateLocale,
    effect(fn) { const cleanup = fn(); duplicateEffects.push(cleanup); return cleanup; },
  };
  try {
    plugin.apply(duplicateCtx);
    assert.equal(duplicateAddCalls, 0, 'an existing vi language must not be registered again');
    assert.equal(duplicateRegistered.get(existingNamespace), existingDictionary, 'another pack dictionary must be kept');
    assert.equal(duplicateRegistered.size, Object.keys(vi).length, 'missing namespaces must still be filled');
    if (duplicateEffects.length !== Object.keys(vi).length + 2) errors.push(`Expected ${Object.keys(vi).length + 2} owned effects with an existing vi, got ${duplicateEffects.length}`);
  } catch (error) {
    errors.push(`client existing-language check failed: ${error.message}`);
  }
  for (const cleanup of duplicateEffects.reverse()) { if (typeof cleanup === 'function') cleanup(); }
  if (duplicateRegistered.size !== 1 || duplicateRegistered.get(existingNamespace) !== existingDictionary) {
    errors.push('client.js removed another language pack namespace on dispose');
  }
  if (duplicateLocale.resolveText !== duplicateOriginalResolveText) {
    errors.push('client.js did not restore resolveText when vi already existed');
  }
}

// 4. Host half syntax/export check (loaded as ESM separately by the test runner
// would be overkill here; ensure the expected export is present).
const host = read('index.js');
if (!/export\s+function\s+apply\s*\(/.test(host)) errors.push('index.js does not export apply()');

report(warnings, 'WARNINGS');
report(errors, 'ERRORS');
console.log(`Checked ${checkedStrings} translated strings across ${viNamespaces.length} namespaces.`);
console.log(`Locales: ${locales.en?.title || '?'} / ${locales.vi?.title || '?'}`);
console.log(`Client artifact: ${Buffer.byteLength(clientCode)} bytes; icon: ${Buffer.byteLength(icon)} bytes.`);
if (errors.length) process.exit(1);
console.log('VALIDATION PASSED');
