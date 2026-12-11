import { TOKEN_HEADER, TOKEN_META } from '@/shared/constants';

export const REPORT_JS = `
document.querySelectorAll('.card').forEach((card) => {
  const buttons = card.querySelectorAll('.views button');
  buttons.forEach((button) => button.addEventListener('click', () => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    card.querySelectorAll('.body [data-view]').forEach((view) => { view.hidden = view.dataset.view !== button.dataset.view; });
    window.dispatchEvent(new Event('resize'));
  }));
  const range = card.querySelector('.slider input');
  if (range) {
    const top = card.querySelector('.frame .top');
    const under = card.querySelector('.frame > img');
    const sync = () => { top.style.width = range.value + '%'; top.querySelector('img').style.width = under.offsetWidth + 'px'; };
    range.addEventListener('input', sync);
    under.addEventListener('load', sync);
    window.addEventListener('resize', sync);
    sync();
  }
});

const approve = document.querySelector('.approve');
if (approve) {
  const token = document.querySelector('meta[name="${TOKEN_META}"]')?.content;
  const boxes = [...document.querySelectorAll('input[data-page]')];
  const button = approve.querySelector('#approve');
  const manual = approve.querySelector('#manual');
  const command = approve.querySelector('#command');
  const copy = approve.querySelector('#copy');
  const status = approve.querySelector('#approve-status');
  const rejects = [...document.querySelectorAll('button.reject')];
  const progress = approve.querySelector('#progress');
  const projection = approve.querySelector('#projection');
  const live = approve.dataset.status === 'true';
  const unique = (list) => [...new Set(list)];
  const pagesIn = (state) => unique([...document.querySelectorAll('.card[data-state="' + state + '"]')].map((card) => card.dataset.page));
  const broken = pagesIn('broken');
  const changed = pagesIn('changed');
  const pages = () => unique(boxes.filter((box) => box.checked).map((box) => box.dataset.page));
  const rejected = () => unique(rejects.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.page));
  const project = () => {
    const yes = pages();
    const no = rejected();
    const open = changed.filter((page) => !yes.includes(page) && !no.includes(page));
    progress.textContent = 'Decided ' + (changed.length - open.length) + ' of ' + changed.length + ' changed pages. A decision covers the page at every viewport.';
    const [outcome, text] = broken.length > 0
      ? ['fail', (live ? 'The blinkplate check stays failing: broken ' : 'CI stays red: broken ') + broken.join(', ') + '. Fix the code and push.']
      : no.length > 0
        ? ['fail', (live ? 'Sets the blinkplate check to failing: rejected ' : 'CI stays red: rejected ') + no.join(', ') + '. Fix the code and push.']
        : open.length > 0
          ? ['wait', (live ? 'The blinkplate check stays pending until you decide: ' : 'CI fails until you decide: ') + open.join(', ') + '.']
          : ['pass', live ? 'Sets the blinkplate check to passing.' : 'CI passes once this approval is pushed.'];
    projection.textContent = text;
    projection.dataset.outcome = outcome;
    document.querySelectorAll('.card[data-state="changed"]').forEach((card) => {
      const decision = yes.includes(card.dataset.page) ? 'approved' : no.includes(card.dataset.page) ? 'rejected' : '';
      const impact = card.querySelector('.impact');
      impact.dataset.default ??= impact.textContent;
      card.dataset.decision = decision;
      impact.textContent = decision === 'approved'
        ? (live ? 'Approved. Counts toward a passing check.' : 'Approved. Passes once the approval is pushed.')
        : decision === 'rejected' ? 'Rejected. Blocks the merge until the code is fixed.' : impact.dataset.default;
    });
  };
  const samePage = (list, page) => list.filter((item) => item.dataset.page === page);
  const refresh = () => {
    const list = pages().join(', ');
    if (command) {
      command.textContent = list === ''
        ? 'Tick a page to build the command.'
        : 'git commit --allow-empty -m "' + approve.dataset.message + '" --trailer "' + approve.dataset.trailer + ': ' + list + '"';
      copy.disabled = list === '';
    }
    button.disabled = live ? list === '' && rejected().length === 0 : list === '';
    project();
  };
  boxes.forEach((box) => box.addEventListener('change', () => {
    samePage(boxes, box.dataset.page).forEach((other) => { other.checked = box.checked; });
    if (box.checked) {
      samePage(rejects, box.dataset.page).forEach((other) => other.setAttribute('aria-pressed', 'false'));
    }
    status.textContent = '';
    refresh();
  }));
  rejects.forEach((reject) => reject.addEventListener('click', () => {
    const pressed = reject.getAttribute('aria-pressed') !== 'true';
    samePage(rejects, reject.dataset.page).forEach((other) => other.setAttribute('aria-pressed', String(pressed)));
    if (pressed) {
      samePage(boxes, reject.dataset.page).forEach((box) => { box.checked = false; });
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
    const chosen = pages();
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
