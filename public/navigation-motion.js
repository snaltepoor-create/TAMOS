'use strict';

// Navigation only: stationary opaque surfaces, one animation on their content.
// Menus, media viewers, keyboard and bottom sheets keep their own behaviour.
window.sferaMotion = (() => {
  const duration = 180, tabDuration = 120, distance = 24;
  const easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:850px),(max-height:500px) and (pointer:coarse)');
  const running = new Map();
  let keyboard = false;
  document.addEventListener('pointerdown', () => { keyboard = false; }, true);
  document.addEventListener('keydown', () => { keyboard = true; }, true);
  const enabled = () => !reduced.matches && !document.body.classList.contains('reduce-motion') && !window.SferaAndroid?.reducedMotion?.();
  const content = surface => surface?.querySelector(':scope > .community-create-screen, :scope > .settings-screen, :scope > .profile-screen, :scope > .contacts-content, :scope > .chat-list-screen, :scope > #active-conversation') || surface;
  const at = x => `translate3d(${x}px,0,0)`; // CSS px are logical units in WebView.
  function finish(surface) { running.get(content(surface))?.finish(); }
  function cancel(surface) { running.get(content(surface))?.cancel(); }

  function play(surface, kind, back = false) {
    const target = content(surface);
    if (!target) return Promise.resolve(true);
    const old = running.get(target);
    // Reverse an interrupted enter from its actual position, without jumping.
    const start = old && kind === 'leave' ? getComputedStyle(target).transform : null;
    old?.cancel();
    if (!enabled() || !target.animate) return Promise.resolve(true);
    let settle, animation;
    const result = new Promise(resolve => { settle = resolve; });
    const record = {cancel: () => end(false), finish: () => end(true)};
    function end(completed) {
      if (running.get(target) !== record) return;
      running.delete(target);
      animation?.cancel();
      target.classList.remove('navigation-moving');
      for (const node of new Set([surface, target])) delete node.dataset.navigationDirection;
      settle(completed);
    }
    running.set(target, record);
    target.classList.add('navigation-moving');
    for (const node of new Set([surface, target])) node.dataset.navigationDirection = kind === 'tab' ? 'tab' : kind === 'leave' || back ? 'back' : 'forward';
    const frames = kind === 'tab' ? [{opacity:0}, {opacity:1}] : [
      {transform:start || at(kind === 'leave' ? 0 : back ? distance : -distance)},
      {transform:at(kind === 'leave' ? -distance : 0)}
    ];
    // Installed synchronously, before the browser can paint the destination.
    animation = target.animate(frames, {duration:kind === 'tab' ? tabDuration : duration, easing, fill:'both'});
    animation.finished.then(() => end(true), () => end(false));
    return result;
  }
  function swap(screen, change, back = false) {
    cancel(screen);
    const result = change(); // Destination (or stable loading shell) exists now.
    void play(screen, 'enter', back);
    return result;
  }
  function finishAll() { for (const item of [...running.values()]) item.finish(); }
  const respectPreferences = () => { if (!enabled()) finishAll(); };
  reduced.addEventListener('change', respectPreferences);
  new MutationObserver(respectPreferences).observe(document.body, {attributes:true, attributeFilter:['class']});
  mobile.addEventListener('change', finishAll);
  window.addEventListener('resize', finishAll);
  return {
    enter: surface => play(surface, 'enter'), leave: surface => play(surface, 'leave'),
    tab: surface => play(surface, 'tab'), swap, finish, cancel, finishAll, respectPreferences, mobile,
    restoreFocus: element => { if (keyboard) element?.focus({preventScroll:true}); },
    get duration() { return duration; }, get tabDuration() { return tabDuration; }
  };
})();
