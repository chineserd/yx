const form = document.querySelector('#app-form');
const account = document.querySelector('#app-account');
const code = document.querySelector('#app-code');
const password = document.querySelector('#app-password');
const consent = document.querySelector('#app-consent');
const consentDialog = document.querySelector('#app-consent-dialog');
const sendCode = document.querySelector('#app-send-code');
const codeStatus = document.querySelector('#app-code-status');
const passwordToggle = document.querySelector('#app-password-toggle');
const policyLinks = [...form.querySelectorAll('.app-policy a')];
const submit = form.querySelector('button[type="submit"]');
const success = document.querySelector('#app-success');
const saveError = document.querySelector('#app-save-error');
const inputs = [account, code, password];
let issuedCode;
let issuedTo;

if (new URLSearchParams(location.search).has('embedded')) {
  document.body.classList.add('app-embedded');
  const back = document.querySelector('#app-back');
  back.href = './app-login.html#login-preview';
  back.target = '_parent';
}

function setError(input, message) {
  const feedback = document.getElementById(`${input.id}-error`);
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  feedback.hidden = !message;
  feedback.textContent = message;
}

function phoneNumber() {
  return account.value.trim().replace(/[\s-]/g, '');
}

function phoneError(phone) {
  if (!phone) return '请输入手机号码。';
  return /^\+?[1-9]\d{7,14}$/.test(phone) ? '' : '请输入有效的手机号码。';
}

function resetCode() {
  issuedTo = '';
  issuedCode = '';
  code.value = '';
  sendCode.textContent = '获取验证码';
  codeStatus.hidden = true;
  setError(code, '');
}

function showPassword(show) {
  password.type = show ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(show));
  passwordToggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
}

for (const input of inputs) {
  input.addEventListener('input', () => {
    setError(input, '');
    saveError.hidden = true;
  });
}

consent.addEventListener('input', () => {
  consent.removeAttribute('aria-invalid');
  saveError.hidden = true;
});

consentDialog.addEventListener('close', () => consent.focus());

account.addEventListener('input', () => {
  if (issuedTo && issuedTo !== phoneNumber()) resetCode();
});

sendCode.addEventListener('click', () => {
  const phone = phoneNumber();
  const message = phoneError(phone);
  setError(account, message);
  if (message) {
    account.focus();
    return;
  }
  const random = crypto.getRandomValues(new Uint32Array(1))[0];
  issuedCode = String(100000 + random % 900000);
  issuedTo = phone;
  code.value = '';
  setError(code, '');
  codeStatus.textContent = `验证码：${issuedCode}`;
  codeStatus.hidden = false;
  sendCode.textContent = '重新获取';
  code.focus();
});

passwordToggle.addEventListener('click', () => showPassword(password.type === 'password'));

form.addEventListener('submit', event => {
  event.preventDefault();
  if (submit.disabled) return;
  saveError.hidden = true;
  if (!consent.checked) {
    consent.setAttribute('aria-invalid', 'true');
    consentDialog.showModal();
    return;
  }

  const phone = phoneNumber();
  const codeMessage = !issuedCode || issuedTo !== phone ? '请先获取验证码。'
    : !code.value.trim() ? '请输入验证码。'
    : code.value.trim() === issuedCode ? '' : '验证码不正确，请重新输入。';
  const correctPassword = /^(?=.*[a-z])(?=.*\d)[a-z\d]{8,16}$/i.test(password.value);
  const messages = [
    phoneError(phone),
    codeMessage,
    correctPassword ? '' : '请设置 8–16 位数字和字母组合的密码。',
  ];
  inputs.forEach((input, index) => setError(input, messages[index]));
  const invalidIndex = messages.findIndex(Boolean);
  if (invalidIndex >= 0) {
    inputs[invalidIndex].focus();
    return;
  }

  submit.disabled = true;
  try {
    consentLogs.add('app', phone, policyLinks.map(link => ({
      name: link.textContent.trim().slice(1, -1),
      url: link.href,
    })), { registered: true });
  } catch {
    saveError.hidden = false;
    submit.disabled = false;
    return;
  }

  form.reset();
  resetCode();
  showPassword(false);
  form.hidden = true;
  success.hidden = false;
  success.querySelector('h2').focus();
});

document.querySelector('#app-return').addEventListener('click', () => {
  success.hidden = true;
  form.hidden = false;
  submit.disabled = false;
  account.focus();
});
