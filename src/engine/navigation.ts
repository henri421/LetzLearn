import { useEffect, useRef } from 'react';

type BackHandler = () => boolean;

const handlerStack: BackHandler[] = [];
let lastRootBackPress = 0;
let rootBackCallback: (() => void) | null = null;

export function setRootBackCallback(cb: (() => void) | null) {
  rootBackCallback = cb;
}

export function useBackHandler(handler: BackHandler, deps: readonly unknown[] = []) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const wrapped: BackHandler = () => handlerRef.current();
    handlerStack.push(wrapped);
    return () => {
      const idx = handlerStack.indexOf(wrapped);
      if (idx !== -1) handlerStack.splice(idx, 1);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function handleBackButton(): boolean {
  for (let i = handlerStack.length - 1; i >= 0; i--) {
    if (handlerStack[i]()) return true;
  }
  return false;
}

export function setupHistoryBackNavigation(): () => void {
  window.history.replaceState({ letzlearnRoot: true }, '');

  const onPopState = () => {
    const handled = handleBackButton();
    if (!handled) {
      const now = Date.now();
      if (now - lastRootBackPress < 2000) {
        return;
      }
      lastRootBackPress = now;
      window.history.pushState({ letzlearnRoot: true }, '');
      rootBackCallback?.();
    }
  };

  window.addEventListener('popstate', onPopState);
  return () => window.removeEventListener('popstate', onPopState);
}

export function pushHistoryState(): void {
  window.history.pushState({ letzlearnNav: true }, '');
}
