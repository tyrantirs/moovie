'use client';

import { useEffect } from 'react';

const REVEALED = 'in';

export function useReveal() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reveal = (el: Element) => {
      el.setAttribute('data-reveal', REVEALED);
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      document.querySelectorAll('[data-reveal]').forEach(reveal);
      const mutation = new MutationObserver(() => {
        document.querySelectorAll('[data-reveal]:not([data-reveal="in"])').forEach(reveal);
      });
      mutation.observe(document.body, { childList: true, subtree: true });
      return () => mutation.disconnect();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveal(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.05 }
    );

    const observe = (root: ParentNode = document) => {
      root
        .querySelectorAll('[data-reveal=""], [data-reveal]:not([data-reveal="in"])')
        .forEach((el) => observer.observe(el));
    };

    observe(document);

    const mutation = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches?.('[data-reveal]')) observer.observe(node);
          observe(node);
        });
      }
    });
    mutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutation.disconnect();
    };
  }, []);
}
