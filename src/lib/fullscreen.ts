export function isElementFullscreen(el?: Element | null): boolean {
  const active = document.fullscreenElement;
  if (!active) return false;
  if (el) return active === el;
  return true;
}

export async function toggleElementFullscreen(
  el: HTMLElement | null | undefined
): Promise<void> {
  if (!el) return;
  try {
    if (document.fullscreenElement === el) {
      await document.exitFullscreen();
    } else if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
      await el.requestFullscreen();
    }
  } catch {
    /* 非対応環境 */
  }
}

export async function exitMediaFullscreen(): Promise<void> {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      /* ignore */
    }
  }
}