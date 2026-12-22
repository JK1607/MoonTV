'use client';

import { useEffect } from 'react';

/**
 * 畫面文字：簡體 → 台灣正體＋台灣用詞（OpenCC s2twp）
 *
 * 例如：视频 → 影片、登录 → 登入、软件 → 軟體、网络 → 網路。
 * - 詞庫（約 1 MB）在背景動態載入，瀏覽器會快取
 * - 只改文字節點與 placeholder / title / aria-label / alt，不碰輸入框內容
 * - 監看 DOM 變化，換頁、捲動載入、彈窗都會即時轉換
 * - 設定 window.__moontvS2T 標記；MoonTV 電視 App 看到標記就不會重複轉換
 */

declare global {
  interface Window {
    __moontvS2T?: boolean;
  }
}

const HAN = /[㐀-鿿]/;
const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'CODE',
  'PRE',
]);
const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
const ATTR_SELECTOR = '[placeholder],[title],[aria-label],[alt]';

/**
 * 詞庫把「面人」一律當成麵粉的「麵人」，臉的「面」要改回來。
 * 例如：泥麵人 → 泥面人；真正麵粉做的「捏麵人」不受影響。
 */
const FACE_NOT_NOODLE = /([泥黑白無鬼])麵人/g;

function isSkipped(node: Node | null): boolean {
  for (let el = node; el && el.nodeType === 1; el = el.parentNode) {
    const e = el as HTMLElement;
    if (SKIP_TAGS.has(e.tagName) || e.isContentEditable) return true;
  }
  return false;
}

export default function TaiwanChineseConverter() {
  useEffect(() => {
    if (window.__moontvS2T) return;
    window.__moontvS2T = true;

    let observer: MutationObserver | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    import('opencc-js/cn2t')
      .then(({ Converter }) => {
        if (cancelled) return;
        const convert = Converter({ from: 'cn', to: 'twp' });
        const cache = new Map<string, string>();
        const pending = new Set<Node>();

        const tw = (s: string): string => {
          const hit = cache.get(s);
          if (hit !== undefined) return hit;
          let v: string;
          try {
            v = convert(s).replace(FACE_NOT_NOODLE, '$1面人');
          } catch {
            v = s;
          }
          if (cache.size > 20000) cache.clear();
          cache.set(s, v);
          cache.set(v, v);
          return v;
        };

        const convertText = (node: Node) => {
          const cur = node.nodeValue || '';
          const v = tw(cur);
          if (v !== cur) node.nodeValue = v;
        };

        const convertAttrs = (el: Element) => {
          for (const a of ATTRS) {
            const cur = el.getAttribute(a);
            if (cur && HAN.test(cur)) {
              const v = tw(cur);
              if (v !== cur) el.setAttribute(a, v);
            }
          }
        };

        const convertTree = (root: Node) => {
          if (!root.isConnected) return;
          if (root.nodeType === Node.TEXT_NODE) {
            if (HAN.test(root.nodeValue || '') && !isSkipped(root.parentNode)) {
              convertText(root);
            }
            return;
          }
          if (root.nodeType !== Node.ELEMENT_NODE || isSkipped(root)) return;

          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) =>
              HAN.test(n.nodeValue || '')
                ? NodeFilter.FILTER_ACCEPT
                : NodeFilter.FILTER_REJECT,
          });
          const texts: Node[] = [];
          let n: Node | null;
          while ((n = walker.nextNode())) texts.push(n);
          texts.forEach((t) => {
            if (!isSkipped(t.parentNode)) convertText(t);
          });

          const el = root as Element;
          convertAttrs(el);
          el.querySelectorAll(ATTR_SELECTOR).forEach(convertAttrs);
        };

        const process = () => {
          timer = null;
          const roots = Array.from(pending);
          pending.clear();
          roots.forEach(convertTree);
        };

        const schedule = (node: Node) => {
          pending.add(node);
          if (!timer) timer = setTimeout(process, 30);
        };

        observer = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.type === 'childList') {
              m.addedNodes.forEach(schedule);
            } else {
              schedule(m.target);
            }
          }
        });
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ATTRS,
        });

        schedule(document.documentElement);
      })
      .catch(() => {
        // 詞庫載入失敗就維持原樣，讓電視 App 有機會自行轉換
        window.__moontvS2T = false;
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, []);

  return null;
}
