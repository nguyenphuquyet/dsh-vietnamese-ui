#!/usr/bin/env node
'use strict';

/**
 * Builds the browser artifact from i18n/vi.json and the package manifest.
 *
 * DSH's client module loader expects a script that registers a lazy factory
 * whose id equals the package name. The factory imports nothing: all
 * translations travel inside client.js, so the plugin has no runtime
 * dependencies beyond the locale service DSH already provides.
 *
 * Usage: node scripts/build-client.cjs
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const translations = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'vi.json'), 'utf8'));
const metadataEn = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'meta.en.json'), 'utf8'));
const metadataVi = JSON.parse(fs.readFileSync(path.join(root, 'i18n', 'meta.vi.json'), 'utf8'));

const missingMetadata = Object.keys(metadataEn).filter((key) => typeof metadataVi[key] !== 'string' || metadataVi[key].trim().length === 0);
const extraMetadata = Object.keys(metadataVi).filter((key) => !(key in metadataEn));
if (missingMetadata.length || extraMetadata.length) {
  throw new Error(`Metadata catalog mismatch: ${missingMetadata.length} missing, ${extraMetadata.length} unexpected`);
}

const sorted = {};
for (const namespace of Object.keys(translations).sort()) {
  sorted[namespace] = {};
  for (const key of Object.keys(translations[namespace])) {
    sorted[namespace][key] = translations[namespace][key];
  }
}

const artifact = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(manifest.name)},
  factory(require) {
    const translations = ${JSON.stringify(sorted, null, 2)};
    const metadataTranslations = ${JSON.stringify(metadataVi, null, 2)};

    // DSH translates bundle display metadata with LocaleRuntime.resolveText().
    // Shipped language packs have no Vietnamese variant, so fill those titles
    // and descriptions while Vietnamese is active and leave every other
    // language, and any object that already carries a Vietnamese translation,
    // to the original implementation.
    function installMetadataTranslations(ctx) {
      const locale = ctx.locale;
      if (locale === null || typeof locale !== 'object' || typeof locale.resolveText !== 'function') {
        return () => {};
      }
      const original = locale.resolveText;
      const ownProperty = Object.prototype.hasOwnProperty.call(locale, 'resolveText');
      const translatedResolveText = function resolveText(text) {
        if (text !== null && typeof text === 'object' && !Array.isArray(text) && text.vi === undefined) {
          const snapshot = typeof locale.getLocale === 'function' ? locale.getLocale() : undefined;
          if (snapshot !== undefined && snapshot.active === 'vi') {
            const translated = metadataTranslations[text.en];
            if (typeof translated === 'string') return translated;
          }
        }
        return original.call(locale, text);
      };
      try {
        locale.resolveText = translatedResolveText;
      } catch (error) {
        console.warn('[vietnamese-ui] Could not install metadata translations', error);
        return () => {};
      }
      if (locale.resolveText !== translatedResolveText) return () => {};
      return () => {
        if (locale.resolveText !== translatedResolveText) return;
        try {
          if (ownProperty) locale.resolveText = original;
          else delete locale.resolveText;
        } catch (error) {
          console.warn('[vietnamese-ui] Could not restore resolveText', error);
        }
      };
    }

    // A future DSH release or another language pack may already own vi.
    // In that case keep the shared language entry and only add the namespaces
    // that are still missing; every registration below is already guarded.
    function installLanguage(ctx) {
      const locale = ctx.locale;
      if (locale === null || typeof locale !== 'object' || typeof locale.addLanguage !== 'function') {
        return () => {};
      }
      let alreadyRegistered = false;
      if (typeof locale.getLocale === 'function') {
        try {
          const snapshot = locale.getLocale();
          const languages = snapshot === null || typeof snapshot !== 'object' ? undefined : snapshot.locales;
          alreadyRegistered = Array.isArray(languages) && languages.some((language) =>
            language !== null && typeof language === 'object' &&
            typeof language.id === 'string' && language.id.toLowerCase() === 'vi');
        } catch (error) {
          console.warn('[vietnamese-ui] Could not inspect registered languages', error);
        }
      }
      if (alreadyRegistered) return () => {};
      try {
        const dispose = locale.addLanguage({ id: 'vi', label: 'Tiếng Việt', fallback: 'en' });
        return typeof dispose === 'function' ? dispose : () => {};
      } catch (error) {
        console.warn('[vietnamese-ui] Could not register the Vietnamese language', error);
        return () => {};
      }
    }

    return {
      inject: ['locale'],
      apply(ctx) {
        ctx.effect(
          () => installLanguage(ctx),
          'vietnamese-ui: language',
        );
        ctx.effect(() => installMetadataTranslations(ctx), 'vietnamese-ui: metadata');

        for (const namespace of Object.keys(translations)) {
          ctx.effect(() => {
            try {
              return ctx.locale.register(namespace, 'vi', translations[namespace]);
            } catch (error) {
              // If a future DSH release (or another language pack) already
              // owns this namespace for Vietnamese, keep the rest of the pack
              // working instead of failing plugin activation.
              console.warn('[vietnamese-ui] Could not register namespace ' + namespace, error);
              return () => {};
            }
          }, 'vietnamese-ui: dictionary ' + namespace);
        }
      },
    };
  },
});
`;

fs.writeFileSync(path.join(root, 'client.js'), artifact, 'utf8');
const namespaceCount = Object.keys(sorted).length;
const keyCount = Object.values(sorted).reduce((sum, dict) => sum + Object.keys(dict).length, 0);
console.log(`Built client.js: ${namespaceCount} namespaces, ${keyCount} strings.`);
