import gsap from 'gsap';

/* start state */
/** shared animation state */
export const sceneState = {
  approach: 0, // 0 wide, 1 on form
  lift: 0,     // hoist raise
  hoist: 0,    // extra rise on exit
  door: 0,     // doors closed -> open
  lock: 0,     // 0 unlocked, 1 locked
  trolley: 0,  // along the jib
  camX: 0,     // pan offset
  pull: 0,     // pull-back on exit
  yaw: 0,      // container twist about its rope: 0 = door end to camera, SIDE_YAW = long side to camera
  focus: 0,    // 1 while typing
  reduced: false,
  skipping: false, // a skip is already in flight
  tl: null as gsap.core.Animation | null,
};
/* end state */

/* start helpers */
export function setFinalState() {
  Object.assign(sceneState, { approach: 1, lift: 1, hoist: 0, door: 1, lock: 0, trolley: 0, camX: 0, pull: 0, yaw: 0 });
}
/** reset to the pre-intro state */
export function resetScene() {
  Object.assign(sceneState, { approach: 0, lift: 0, hoist: 0, door: 0, lock: 0, trolley: 0, camX: 0, pull: 0, yaw: 0, focus: 0, skipping: false });
}
export function setFocus(v: 0 | 1) {
  gsap.to(sceneState, { focus: v, duration: 0.6, ease: 'power2.out', overwrite: 'auto' });
}
export function killTimelines() { sceneState.tl?.kill(); sceneState.tl = null; }
/* end helpers */

/* start intro */
export function playIntro(onDone: () => void) {
  const s = sceneState;
  const tl = gsap.timeline({ onComplete: onDone });
  tl.to(s, { approach: 0.4, duration: 3, ease: 'power2.out' })
    .to(s, { trolley: 0.6, duration: 1.6, ease: 'sine.inOut' }, 1.2)
    .to(s, { lift: 1, duration: 2.4, ease: 'power2.inOut' }, 1.6)
    .to(s, { trolley: 0, duration: 1.8, ease: 'sine.inOut' }, 2.8)
    .to(s, { door: 1, duration: 2.6, ease: 'power2.inOut' }, 3.4)
    .to(s, { approach: 1, duration: 2.6, ease: 'power2.inOut' }, 3.8);
  s.tl = tl;
}

/** skip to the intro end pose */
export function skipIntro(onDone: () => void) {
  const s = sceneState;
  if (s.skipping) return; // repeated taps are ignored: one skip, one completion
  s.skipping = true;
  s.tl?.kill();
  gsap.killTweensOf(s); // nothing else may keep driving the pose while it settles
  // every field lands on the same pose setFinalState() uses, so crane, doors, camera and form agree
  s.tl = gsap.to(s, {
    approach: 1, lift: 1, door: 1, trolley: 0, hoist: 0, lock: 0, camX: 0, pull: 0, yaw: 0, focus: 0,
    duration: 1.1, ease: 'power2.inOut',
    onComplete: () => { s.skipping = false; s.tl = null; onDone(); },
  });
}
/* end intro */

/* start exit */
export function playExit(onCover: () => void, onDone: () => void) {
  const s = sceneState;
  const tl = gsap.timeline({ onComplete: onDone });
  tl    .to(s, { door: 0, duration: 1.0, ease: 'power3.in' }, 0)      // doors swing shut, accelerating into the frame
    .to(s, { door: 0.14, duration: 0.18, ease: 'power2.out' }, 1.0) // doors rebound
    .to(s, { door: 0, duration: 0.26, ease: 'power4.in' }, 2.2)  // slam shut
    .to(s, { lock: 1, duration: 0.45, ease: 'power2.inOut' }, 1.5)  // cam-lock folds in
    .to(s, { hoist: 1, duration: 1.9, ease: 'power2.inOut' }, 2.2)  // locked box rises
    .to(s, { pull: 1, duration: 3.2, ease: 'power2.inOut' }, 0)
    .to(s, { trolley: 15, duration: 6, ease: 'power2.inOut' }, 0.5)
    .to(s, { camX: 3, duration: 2.2, ease: 'power2.inOut' }, 0.5)
    .to(s, { camX: -10, duration: 3.4, ease: 'power3.inOut' }, 3.0)
    .call(onCover, [], 5.0)
    .to({}, { duration: 1.2 }, 5.0);
  s.tl = tl;
}
/* end exit */

/* start side view */
/** container turn that shows its long side (about 54 degrees) */
export const SIDE_YAW = 0.95;

/** login -> long side: the doors shut (same motion as the exit), then the hung container twists on its rope */
export function playToSide(onDone: () => void) {
  const s = sceneState;
  s.tl?.kill();
  const tl = gsap.timeline({ onComplete: () => { s.tl = null; onDone(); } });
  tl    .to(s, { door: 0, duration: 1.0, ease: 'power3.in' }, 0)        // doors swing shut
    .to(s, { door: 0.14, duration: 0.18, ease: 'power2.out' }, 1.0)   // rebound
    .to(s, { door: 0, duration: 0.26, ease: 'power4.in' }, 1.18)      // slam shut
    .to(s, { lock: 1, duration: 0.45, ease: 'power2.inOut' }, 0.9)    // cam-lock folds in
    .to(s, { yaw: SIDE_YAW + 0.045, duration: 2.7, ease: 'power2.inOut' }, 1.7) // heavy load: slow start, slow stop
    .to(s, { yaw: SIDE_YAW, duration: 0.9, ease: 'sine.inOut' }, 4.4);            // small twist-back as it settles
  s.tl = tl;
}

/** long side -> login: the container turns back, the cam-lock unfolds and the doors open again */
export function playToFront(onDone: () => void, delay = 0) {
  const s = sceneState;
  s.tl?.kill();
  const tl = gsap.timeline({ delay, onComplete: () => { s.tl = null; onDone(); } });
  tl    .to(s, { yaw: -0.04, duration: 2.4, ease: 'power2.inOut' }, 0)
    .to(s, { yaw: 0, duration: 0.8, ease: 'sine.inOut' }, 2.4)
    .to(s, { lock: 0, duration: 0.45, ease: 'power2.inOut' }, 2.6)
    .to(s, { door: 1, duration: 2.2, ease: 'power2.inOut' }, 2.9);
  s.tl = tl;
}
/* end side view */
