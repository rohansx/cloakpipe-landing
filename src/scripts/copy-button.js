// Copy buttons: <button data-copy="#target" aria-label="Copy" hidden>(icons)</button>.
// The result is set as data-state (the CSS swaps the icon) and as the label.
// The button is hidden in the markup and shown here, so without this script
// the command is plain selectable text.
for (const btn of document.querySelectorAll('button[data-copy]')) {
  const src = document.querySelector(btn.dataset.copy);
  if (!src) continue;
  btn.hidden = false;
  const say = (state) => { btn.dataset.state = state; btn.title = state; btn.setAttribute('aria-label', state); };
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(src.textContent.trim());
      say('Copied');
    } catch {
      // No clipboard access (insecure context or permission denied): select it instead.
      getSelection().selectAllChildren(src);
      say('Selected');
    }
    setTimeout(() => { delete btn.dataset.state; btn.title = 'Copy'; btn.setAttribute('aria-label', 'Copy'); }, 2000);
  });
}
