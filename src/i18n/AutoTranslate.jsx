import { useEffect } from 'react';
import { useI18n } from './I18n.jsx';
import { LANGUAGES } from './languages.js';
import { translateTexts } from '@/services/translate.service.js';

/**
 * Live translation for languages without a built-in text table (for example Chinese).
 * It translates the English text on screen with Google Cloud Translation, and keeps it translated as the screen changes.
 * It skips the map, the language picker and anything marked data-no-translate. Going back to English restores the original text.
 * Renders nothing.
 */
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT']);
const SKIP_INSIDE = '.leaflet-container, .lang-select, [data-no-translate]';

// Visible text nodes under the app that still show English.
function textNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const el = node.parentElement;
      if (!el || SKIP_TAGS.has(el.tagName) || el.closest(SKIP_INSIDE)) return NodeFilter.FILTER_REJECT;
      return node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

// Input placeholders (the "Find stops…" hint and the From / To boxes).
function placeholderEls(root) {
  return [...root.querySelectorAll('[placeholder]')].filter((el) => !el.closest(SKIP_INSIDE));
}

export default function AutoTranslate() {
  const { lang } = useI18n();

  useEffect(() => {
    const root = document.querySelector('.app');
    if (!root) return undefined;
    const target = LANGUAGES.find((l) => l.code === lang)?.google; // undefined for English and the built-in languages

    const originalText = new Map(); // text node → the English it held before we changed it
    const writtenText = new Map(); // text node → the translation we put there
    const originalPh = new Map(); // element → its English placeholder
    const writtenPh = new Map(); // element → the translated placeholder we set
    let cancelled = false;
    let timer = null;
    let observer = null;

    function watch() {
      observer?.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
    }

    async function translateNew() {
      if (!target || cancelled) return;
      // Anything whose text is not our own translation is new English (or never translated).
      const nodes = textNodes(root).filter((n) => writtenText.get(n) !== n.nodeValue);
      const els = placeholderEls(root).filter((el) => writtenPh.get(el) !== el.placeholder);
      const texts = [...new Set([...nodes.map((n) => n.nodeValue.trim()), ...els.map((el) => el.placeholder.trim())])].filter(Boolean);
      if (!texts.length) return;

      let translated;
      try {
        translated = await translateTexts(texts, target);
      } catch {
        return; // keep the English on screen if the translation service is unavailable
      }
      if (cancelled) return;
      const dict = new Map(texts.map((t, i) => [t, translated[i]]));

      observer?.disconnect(); // our own changes must not trigger another pass
      for (const n of nodes) {
        const src = n.nodeValue;
        const core = src.trim();
        if (!dict.has(core)) continue;
        const out = src.replace(core, dict.get(core));
        originalText.set(n, src);
        n.nodeValue = out;
        writtenText.set(n, out);
      }
      for (const el of els) {
        const src = el.placeholder;
        const core = src.trim();
        if (!dict.has(core)) continue;
        const out = src.replace(core, dict.get(core));
        originalPh.set(el, src);
        el.placeholder = out;
        writtenPh.set(el, out);
      }
      watch();
    }

    // Puts back the English, but only where the text is still our translation (React may already have changed it).
    function restore() {
      for (const [n, src] of originalText) if (writtenText.get(n) === n.nodeValue) n.nodeValue = src;
      for (const [el, src] of originalPh) if (writtenPh.get(el) === el.placeholder) el.placeholder = src;
      originalText.clear();
      writtenText.clear();
      originalPh.clear();
      writtenPh.clear();
    }

    observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(translateNew, 300); // wait for a burst of changes to finish
    });
    watch();
    translateNew();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      observer.disconnect();
      restore();
    };
  }, [lang]);

  return null;
}
