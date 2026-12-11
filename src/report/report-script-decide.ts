import { TOKEN_HEADER, TOKEN_META } from '@/shared/constants';

export const DECIDE_JS = `
const dock = $('.approve');
if (dock) {
  const token = $('meta[name="${TOKEN_META}"]')?.content;
  const boxes = $$('input[data-page]');
  const rejects = $$('button.reject');
  const button = $('#approve', dock);
  const manual = $('#manual', dock);
  const command = $('#command', dock);
  const copy = $('#copy', dock);
  const status = $('#approve-status', dock);
  const progress = $('#progress', dock);
  const projection = $('#projection', dock);
  const live = dock.dataset.status === 'true';
  const broken = $$('.page[data-state="broken"]').map((page) => page.dataset.page);
  const changed = boxes.map((box) => box.dataset.page);
  const ticked = () => boxes.filter((box) => box.checked).map((box) => box.dataset.page);
  const rejected = () => rejects.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.page);
  const mark = (name, decision) => {
    const page = pages.find((p) => p.dataset.page === name);
    const row = rows.find((r) => r.dataset.page === name);
    const impact = $('.impact', page);
    impact.dataset.default ??= impact.textContent;
    page.dataset.decision = decision;
    row.dataset.decision = decision;
    $('.mk', row).textContent = decision === 'approved' ? '✓' : decision === 'rejected' ? '✕' : '';
    impact.textContent = decision === 'approved'
      ? (live ? 'Approved. Counts toward a passing check.' : 'Approved. Passes once the approval is pushed.')
      : decision === 'rejected' ? 'Rejected. Blocks the merge until the code is fixed.' : impact.dataset.default;
  };
  const project = () => {
    const yes = ticked();
    const no = rejected();
    const open = changed.filter((page) => !yes.includes(page) && !no.includes(page));
    progress.textContent = (changed.length - open.length) + ' of ' + changed.length + ' decided';
    const [outcome, text] = broken.length > 0
      ? ['fail', (live ? 'The blinkplate check stays failing: broken ' : 'CI stays red: broken ') + broken.join(', ') + '. Fix the code and push.']
      : no.length > 0
        ? ['fail', (live ? 'Sets the blinkplate check to failing: rejected ' : 'CI stays red: rejected ') + no.join(', ') + '. Fix the code and push.']
        : open.length > 0
          ? ['wait', (live ? 'The blinkplate check stays pending until you decide: ' : 'CI fails until you decide: ') + open.join(', ') + '.']
          : ['pass', live ? 'Sets the blinkplate check to passing.' : 'CI passes once this approval is pushed.'];
    projection.textContent = text;
    projection.dataset.outcome = outcome;
    changed.forEach((name) => mark(name, yes.includes(name) ? 'approved' : no.includes(name) ? 'rejected' : ''));
  };
  const refresh = () => {
    const list = ticked().join(', ');
    if (command) {
      command.textContent = list === ''
        ? 'Tick a page to build the command.'
        : 'git commit --allow-empty -m "' + dock.dataset.message + '" --trailer "' + dock.dataset.trailer + ': ' + list + '"';
      copy.disabled = list === '';
    }
    button.disabled = live ? list === '' && rejected().length === 0 : list === '';
    project();
  };
  boxes.forEach((box) => box.addEventListener('change', () => {
    if (box.checked) {
      rejects.filter((r) => r.dataset.page === box.dataset.page).forEach((r) => r.setAttribute('aria-pressed', 'false'));
    }
    status.textContent = '';
    refresh();
  }));
  rejects.forEach((reject) => reject.addEventListener('click', () => {
    const pressed = reject.getAttribute('aria-pressed') !== 'true';
    reject.setAttribute('aria-pressed', String(pressed));
    if (pressed) {
      boxes.filter((box) => box.dataset.page === reject.dataset.page).forEach((box) => { box.checked = false; });
    }
    status.textContent = '';
    refresh();
  }));
  button.hidden = !token;
  manual.hidden = Boolean(token);
  copy?.addEventListener('click', () => {
    navigator.clipboard.writeText(command.textContent).then(
      () => { status.textContent = 'Command copied.'; },
      () => { status.textContent = 'Copy failed. Select the command and copy it.'; },
    );
  });
  button.addEventListener('click', async () => {
    const chosen = ticked();
    button.disabled = true;
    status.textContent = live ? 'Updating the check...' : 'Committing...';
    try {
      const response = await fetch('/api/approve', {
        method: 'POST',
        headers: { 'content-type': 'application/json', '${TOKEN_HEADER}': token },
        body: JSON.stringify({ pages: chosen, rejected: rejected() }),
      });
      const body = await response.json();
      status.textContent = response.ok
        ? (live ? body.check : 'Committed approval for ' + chosen.join(', ') + '. Push to re-run CI.')
        : 'Approval failed: ' + body.error;
    } catch (error) {
      status.textContent = 'Approval failed: ' + error.message;
    }
    button.disabled = false;
  });
  refresh();
}
`;
