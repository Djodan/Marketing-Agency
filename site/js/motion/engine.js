// GSAP core + ScrollTrigger, vendored in site/js/vendor (UMD builds, loaded by index.html as deferred classic
// scripts: they can't attach to window from strict module scope) and shared by every motion module.
// Eases mirror the CSS tokens in tokens.css so JS and CSS motion feel like one system.

export const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);

export const EASE = {
  out: 'expo.out',        // entrances, reveals (~ --ease-soft)
  soft: 'power3.out',     // small UI swaps, counters
  inOut: 'power3.inOut',  // on-screen movement
  spring: 'elastic.out(1, 0.45)', // magnetic release
};
gsap.defaults({ ease: EASE.out, duration: 0.8 });

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
