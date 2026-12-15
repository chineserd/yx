const form = document.querySelector('#sign-in-form');
const account = document.querySelector('#sign-in-account');
const prefix = document.querySelector('#sign-in-prefix');
const password = document.querySelector('#sign-in-password');
const code = document.querySelector('#sign-in-code');
const consent = document.querySelector('#app-consent');
const codeStatus = document.querySelector('#sign-in-code-status');
const passwordToggle = document.querySelector('#sign-in-password-toggle');
const passwordPanel = document.querySelector('#sign-in-password-panel');
const codePanel = document.querySelector('#sign-in-code-panel');
const submit = form.querySelector('[type="submit"]');
const policyLinks = [...form.querySelectorAll('.app-policy a')];
const saveError = document.querySelector('#sign-in-save-error');
const success = document.querySelector('#sign-in-success');
const accountButtons = [...form.querySelectorAll('[data-account-mode]')];
const methodButtons = [...form.querySelectorAll('[data-app-method]')];
const codeButton = methodButtons.find(button => button.dataset.appMethod === 'code');
let accountMode = 'personal';
let method = 'password';
let issuedTo = '';
let issuedCode = '';

if (new URLSearchParams(location.search).has('embedded')) {
  document.body.classList.add('app-embedded');
  const register = document.querySelector('#app-new-account');
  register.href = './app-login.html#register-preview';
  register.target = '_parent';
}

function fieldError(input, message) {
  const feedback = document.getElementById(`${input.id}-error`);
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  feedback.textContent = message;
  feedback.hidden = !message;
}

function loginAccount() {
  const text = account.value.trim();
  if (!text || accountMode === 'school' || text.includes('@')) return text;
  const phone = text.replace(/[\s-]/g, '');
  return phone.startsWith('+') ? phone : prefix.value + phone;
}

function validateAccount() {
  const value = account.value.trim();
  if (!value) return accountMode === 'school' ? '请输入学校账号。' : '请输入手机号码或邮箱。';
  if (accountMode === 'school') return '';
  const valid = value.includes('@')
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    : /^\+?[1-9]\d{7,14}$/.test(value.replace(/[\s-]/g, ''));
  return valid ? '' : '请输入有效的手机号码或邮箱。';
}

function resetCode() {
  issuedCode = '';
  issuedTo = '';
  code.value = '';
  codeStatus.hidden = true;
  fieldError(code, '');
}

function setMethod(value) {
  method = value;
  for (const button of methodButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.appMethod === method));
  }
  passwordPanel.hidden = method !== 'password';
  codePanel.hidden = method !== 'code';
  fieldError(password, '');
  fieldError(code, '');
}

function updatePrefix() {
  prefix.hidden = accountMode === 'school' || account.value.includes('@');
  if (issuedTo !== loginAccount()) resetCode();
}

function togglePassword(show) {
  password.type = show ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(show));
  passwordToggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
}

for (const button of accountButtons) {
  button.addEventListener('click', () => {
    if (accountMode === button.dataset.accountMode) return;
    accountMode = button.dataset.accountMode;
    for (const choice of accountButtons) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    account.value = '';
    password.value = '';
    account.placeholder = accountMode === 'school' ? '请输入学校账号' : '请输入手机号码或邮箱';
    codeButton.hidden = accountMode === 'school';
    fieldError(account, '');
    setMethod('password');
    updatePrefix();
  });
}

for (const button of methodButtons) {
  button.addEventListener('click', () => setMethod(button.dataset.appMethod));
}
for (const input of [account, password, code, consent]) {
  input.addEventListener('input', () => {
    fieldError(input, '');
    saveError.hidden = true;
  });
}
account.addEventListener('input', updatePrefix);
prefix.addEventListener('change', updatePrefix);
passwordToggle.addEventListener('click', () => togglePassword(password.type === 'password'));

document.querySelector('#sign-in-send-code').addEventListener('click', () => {
  const message = validateAccount();
  fieldError(account, message);
  if (message) {
    account.focus();
    return;
  }
  issuedTo = loginAccount();
  issuedCode = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
  code.value = '';
  fieldError(code, '');
  codeStatus.textContent = `验证码：${issuedCode}`;
  codeStatus.hidden = false;
  code.focus();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (submit.disabled) return;
  const credential = method === 'password' ? password : code;
  const credentialError = method === 'password'
    ? (password.value ? '' : '请输入密码。')
    : (!issuedCode || issuedTo !== loginAccount() ? '请先获取验证码。'
      : code.value.trim() === issuedCode ? '' : '验证码不正确，请重新输入。');
  const fields = [
    [account, validateAccount()],
    [credential, credentialError],
    [consent, consent.checked ? '' : '请先勾选同意《用户协议》与《隐私政策》。'],
  ];
  for (const [input, message] of fields) fieldError(input, message);
  const invalid = fields.find(([, message]) => message);
  if (invalid) {
    invalid[0].focus();
    return;
  }

  submit.disabled = true;
  saveError.hidden = true;
  try {
    consentLogs.add('app', loginAccount(), policyLinks.map(link => ({
      name: link.textContent.trim().slice(1, -1),
      url: link.href,
    })));
  } catch {
    saveError.hidden = false;
    submit.disabled = false;
    return;
  }
  form.reset();
  resetCode();
  togglePassword(false);
  form.hidden = true;
  success.hidden = false;
  success.querySelector('h2').focus();
});

document.querySelector('#sign-in-return').addEventListener('click', () => {
  success.hidden = true;
  form.hidden = false;
  submit.disabled = false;
  account.focus();
});
