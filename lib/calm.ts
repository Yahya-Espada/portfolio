// One answer to "should things move?": the visitor's system setting, or the pause button.
let paused = false;
const listeners = new Set<() => void>();
export const calm = () => paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
export const setPaused = (v: boolean) => { paused = v; document.documentElement.toggleAttribute("data-paused", v); listeners.forEach((f) => f()); };
export const onPause = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
