/* Shapes · Dialog. A modal <dialog> that arrives from the button that opened it.
   showModal() does the top layer, the focus trap, the inert page and Esc; this adds what the platform can't:
   the grow origin at the invoker, an exit that plays before the dialog really closes (held with data-closing),
   focus back to the invoker, and form[method=dialog] buttons that close through the same exit. A submit whose
   default the page has already prevented (a listener on the form) is the page's to handle: the dialog stays
   open until the page calls close().
   Backdrop click closes it when the dialog has closedby="any": natively where closedby exists (the light
   dismiss fires `cancel`, which we take over so the exit plays), by script elsewhere.
   Invoker commands work too: <button commandfor="id" command="show-modal"> opens it from that button, and
   command="close" closes it with the button's value. They are taken over so the motion plays; where the browser
   has no commands, a click does the same. A close button that is not a submit button keeps Enter in a field
   for the form's own submit button.
   role="alertdialog" makes it a confirmation: give it no closedby and put autofocus on the safe button. */
import { settled, instance } from "../motion.js";

export function createDialog(dialog) {
  const { on, destroy } = instance(dialog, createDialog);
  let returnTo = null;
  const isOpen = () => dialog.open && !dialog.hasAttribute("data-closing");
  const light = () => dialog.getAttribute("closedby") === "any" && !("closedBy" in dialog);

  /* The dialog is centred in the viewport, so the invoker's offset from the viewport centre is its offset
     from the dialog's centre: the origin needs no measuring after the dialog is shown. */
  function open(invoker) {
    if (isOpen()) return;
    returnTo = invoker ?? document.activeElement;
    if (invoker) {
      const r = invoker.getBoundingClientRect();
      dialog.style.setProperty("--_dx", `${r.left + r.width / 2 - document.documentElement.clientWidth / 2}px`);
      dialog.style.setProperty("--_dy", `${r.top + r.height / 2 - innerHeight / 2}px`);
    } else { dialog.style.removeProperty("--_dx"); dialog.style.removeProperty("--_dy"); }
    dialog.removeAttribute("data-closing");
    if (!dialog.open) { dialog.returnValue = ""; dialog.showModal(); }   // Esc after an earlier "save" reads ""
  }

  function close(returnValue) {
    if (!isOpen()) return;
    dialog.setAttribute("data-closing", "");
    getComputedStyle(dialog).opacity;                        // start the exit transition now
    settled(dialog).then(() => {
      if (!dialog.hasAttribute("data-closing")) return;     // reopened meanwhile
      dialog.close(returnValue);
      restore();                                            // now, not in the queued close event
    });
  }

  function restore() {
    dialog.removeAttribute("data-closing");
    if (returnTo?.isConnected && !dialog.open) returnTo.focus({ preventScroll: true });
  }
  on(dialog, "close", restore);                // also covers a close we didn't start (form, script)
  // focus stays in the dialog while it leaves, so a key or typed text would still edit or submit it: take neither
  const leaving = e => { if (dialog.hasAttribute("data-closing")) { e.preventDefault(); e.stopPropagation(); } };
  on(dialog, "keydown", leaving, true); on(dialog, "beforeinput", leaving, true);
  on(dialog, "cancel", e => { e.preventDefault(); close(); });          // Esc plays the exit too
  on(dialog, "submit", e => {
    if (e.target.method !== "dialog" || e.defaultPrevented) return;   // the page is handling it
    e.preventDefault();
    close(e.submitter?.value ?? "");
  });
  function command(name, source) {
    if (name === "show-modal") open(source);
    else if (name === "close" || name === "request-close") close(source?.value);
    else return false;
    return true;
  }
  on(dialog, "command", e => { if (command(e.command, e.source)) e.preventDefault(); });
  if (!("commandForElement" in HTMLButtonElement.prototype)) on(document, "click", e => {
    const b = e.target.closest?.("button[commandfor]");
    if (b?.getAttribute("commandfor") === dialog.id) command(b.getAttribute("command"), b);
  });

  let downOutside = false;                                   // a drag that starts inside and ends outside is not a dismiss
  const outside = e => { const r = dialog.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  on(dialog, "pointerdown", e => (downOutside = light() && outside(e)));
  on(dialog, "click", e => { if (downOutside && outside(e)) close(); downOutside = false; });

  return { open, close, isOpen, destroy };
}
