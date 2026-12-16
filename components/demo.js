/* The stage every component demo stands on. A demo page loads this as a classic script in <head>:
     <script src="../demo.js"></script>
   ?collection=lucent|tactile|graphic picks the collection (default lucent); ?motion=reduce|full overrides the
   system setting; ?state=<name> puts the demo in that state once loaded, and ?frame hides the scrollbars and ?freeze holds the
   state's animations where it leaves them (the catalog frames each demo this way, and { shapes: "replay" } performs the state again from rest). The page then registers itself with window.demoStage({ play, states }):
     play()   the component's moment, run on load in docs embeds and on { shapes: "play" } messages
     states   { name: async () => {...} } — each puts the demo into one state for screenshots and tests
   This file is demo chrome only; it is not part of any collection. */
(function () {
  const q = new URLSearchParams(location.search);
  const collection = ["tactile", "graphic"].includes(q.get("collection")) ? q.get("collection") : "lucent";
  const root = document.documentElement;
  root.dataset.collection = collection;
  if (q.get("motion")) root.dataset.motion = q.get("motion");
  if (q.has("frame")) {
    // A framed demo is a picture: nothing in it may take focus, or the page around it would lose its place.
    root.style.overflow = "hidden";
    root.inert = true;
    HTMLElement.prototype.focus = SVGElement.prototype.focus = function () {};
    const showModal = HTMLDialogElement.prototype.showModal;   // a modal escapes its ancestors' inertness, so it is made inert itself
    HTMLDialogElement.prototype.showModal = function () { this.inert = true; showModal.call(this); };
  }
  const here = document.currentScript.src;
  for (const href of [`../collections/${collection}.css`, "demo.css"]) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL(href, here).href;
    document.head.append(link);
  }
  window.demoStage = ({ play = async () => {}, states = {} } = {}) => {
    window.demo = { collection, play, states };
    addEventListener("message", e => {
      if (e.data?.shapes === "play") play();
      if (e.data?.shapes === "motion") root.dataset.motion = e.data.value;
    });
    if (q.has("autoplay")) addEventListener("load", () => setTimeout(play, 400));
    const held = states[q.get("state")], rest = Object.values(states)[0];
    let busy = false, frozen = [];
    const hold = async () => {
      for (const a of frozen.splice(0)) a.finish();          // let a caught moment finish before the next
      await held();
      if (q.has("freeze")) for (const a of document.getAnimations()) if (a.playState === "running") { a.pause(); frozen.push(a); }
    };
    const perform = async () => {
      if (busy || !held) return;
      busy = true;
      if (held !== rest) { await rest?.(); await new Promise(r => setTimeout(r, 300)); }
      await hold();
      busy = false;
    };
    if (held) addEventListener("load", () => setTimeout(() => { busy = true; hold().finally(() => (busy = false)); }, 150));
    addEventListener("message", e => e.data?.shapes === "replay" && perform());
  };
})();
