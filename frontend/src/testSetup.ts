import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

function polyfillDialogElement() {
  if (typeof HTMLDialogElement === 'undefined') return;

  const proto = HTMLDialogElement.prototype;

  if (typeof proto.show !== 'function') {
    proto.show = function show(this: HTMLDialogElement) {
      this.open = true;
    };
  }

  if (typeof proto.showModal !== 'function') {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
  }

  if (typeof proto.close !== 'function') {
    proto.close = function close(this: HTMLDialogElement) {
      if (!this.open) return;
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    const openDialogs = document.querySelectorAll('dialog[open]');
    const dialog = openDialogs[openDialogs.length - 1];
    if (!(dialog instanceof HTMLDialogElement)) return;

    const cancelEvent = new Event('cancel', { cancelable: true });
    const cancelled = !dialog.dispatchEvent(cancelEvent);
    if (!cancelled) {
      dialog.close();
    }
  });
}

function polyfillMatchMedia() {
  if (typeof window.matchMedia === 'function') {
    return;
  }

  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

polyfillDialogElement();
polyfillMatchMedia();

afterEach(() => {
  cleanup();
});
