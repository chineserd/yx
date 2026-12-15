const tabs = [...document.querySelectorAll('[role="tab"]')];
const form = document.querySelector('#account-form');
const account = document.querySelector('#account');
const password = document.querySelector('#password');
const answer = document.querySelector('#answer');
const consent = document.querySelector('#consent');
const consentNote = document.querySelector('#consent-note');
const consentNoteToggle = document.querySelector('#consent-note-toggle');
const consentLinks = [...document.querySelectorAll('.policy-links a')];
const submit = form.querySelector('button[type="submit"]');
const expression = document.querySelector('#captcha-expression');
const result = document.querySelector('#form-result');
const challenges = [[9, 2], [6, 3], [8, 4], [5, 2]];
let challengeIndex = 0;
let consentAccount;
let consentRemembered = false;
let consentNotePinned = false;

function showConsentNote(show) {
  consentNote.hidden = !show;
  consentNoteToggle.setAttribute('aria-expanded', String(show));
}

function closeConsentNote(restoreFocus = false) {
  consentNotePinned = false;
  showConsentNote(false);
  if (restoreFocus) consentNoteToggle.focus();
}

consentNoteToggle.addEventListener('click', () => {
  consentNotePinned = !consentNotePinned;
  showConsentNote(consentNotePinned);
});
consentNoteToggle.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showConsentNote(true);
});
for (const element of [consentNoteToggle, consentNote]) {
  element.addEventListener('pointerleave', () => {
    window.setTimeout(() => {
      if (!consentNotePinned && !consentNoteToggle.matches(':hover') && !consentNote.matches(':hover')
        && !consentNote.contains(document.activeElement)) showConsentNote(false);
    }, 180);
  });
}
document.querySelector('#consent-note-close').addEventListener('click', () => closeConsentNote(true));
document.addEventListener('pointerdown', event => {
  if (!consentNote.hidden && !consentNote.contains(event.target) && !consentNoteToggle.contains(event.target)) {
    closeConsentNote();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !consentNote.hidden) closeConsentNote(consentNote.contains(document.activeElement));
});

function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const positions = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = tabs[positions[event.key]];
    selectTab(next);
    next.focus();
  });
}

function fieldError(input, message = '') {
  const error = document.getElementById(`${input.id}-error`);
  if (message) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
  error.textContent = message;
  error.hidden = !message;
}

function syncConsent() {
  const name = account.value.trim();
  if (name === consentAccount) return;

  consentAccount = name;
  try {
    consentRemembered = Boolean(name) && consentLogs.remembersAdminConsent(name);
  } catch {
    consentRemembered = false;
  }
  consent.checked = consentRemembered;
  fieldError(consent);
}

account.addEventListener('input', syncConsent);

const validators = new Map([
  [account, () => account.value.trim() ? '' : '请输入账号。'],
  [password, () => password.value ? '' : '请输入密码。'],
  [answer, () => {
    const value = answer.value.trim();
    const [first, second] = challenges[challengeIndex];
    if (!value) return '请输入运算答案。';
    return /^\d+$/.test(value) && Number(value) === first + second
      ? ''
      : '运算答案不正确，请重新输入。';
  }],
  [consent, () => consent.checked ? '' : '请先勾选同意《用户协议》与《隐私政策》。'],
]);

for (const [input, validate] of validators) {
  input.addEventListener('input', () => {
    fieldError(input);
    result.hidden = true;
  });
  input.addEventListener('blur', () => {
    if (input.value && input !== consent) fieldError(input, validate());
  });
}

document.querySelector('#captcha-refresh').addEventListener('click', () => {
  challengeIndex = (challengeIndex + 1) % challenges.length;
  const [first, second] = challenges[challengeIndex];
  expression.textContent = `${first}+${second}=?`;
  answer.value = '';
  fieldError(answer);
  result.hidden = true;
  answer.focus();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (submit.disabled) return;
  syncConsent();
  result.hidden = true;
  let firstInvalid;
  for (const [input, validate] of validators) {
    const message = validate();
    fieldError(input, message);
    if (message && !firstInvalid) firstInvalid = input;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  submit.disabled = true;
  try {
    if (!consentRemembered) {
      consentLogs.add('admin', consentAccount, consentLinks.map(link => ({
        name: link.textContent.trim().slice(1, -1),
        url: link.href,
      })), { rememberConsent: true });
    }
  } catch {
    submit.disabled = false;
    result.textContent = '同意记录保存失败，请重试。';
    result.hidden = false;
    return;
  }
  form.reset();
  location.assign('./consent-logs.html');
});

window.addEventListener('pageshow', () => {
  submit.disabled = false;
  consentAccount = undefined;
  syncConsent();
});
syncConsent();
