// Counts the bottom sheets on the focused screen. The tab bar floats above every tab screen, so it
// would cover the bottom of a sheet; it hides while one is open.
import { useEffect, useSyncExternalStore } from 'react';

let openCount = 0;
const listeners = new Set<() => void>();

function change(delta: number) {
  openCount += delta;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Counts this sheet as open while `isOpen` is true, until it closes or unmounts. */
export function useRegisterOpenSheet(isOpen: boolean) {
  useEffect(() => {
    if (!isOpen) return;
    change(1);
    return () => change(-1);
  }, [isOpen]);
}

export function useIsSheetOpen(): boolean {
  return useSyncExternalStore(subscribe, () => openCount > 0, () => false);
}
