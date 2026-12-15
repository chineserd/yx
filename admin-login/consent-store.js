const consentLogs = (() => {
  const prefix = 'chineserd.admin-login.consent.v1.';
  const sources = new Map([
    ['app', 'App 登录'],
    ['admin', '后台账号登录'],
  ]);
  const samplePolicies = [{ name: '用户协议' }, { name: '隐私政策' }];
  const sampleRecords = [
    {
      account: 'user_1082', channel: 'app',
      registeredAt: '2026-12-12T08:26:04+08:00', agreedAt: '2026-12-12T08:26:12+08:00',
    },
    {
      account: 'user_1047', channel: 'app',
      registeredAt: '2026-12-10T19:20:38+08:00', agreedAt: '2026-12-10T19:23:16+08:00',
    },
    {
      account: 'ops_service03', channel: 'admin',
      registeredAt: '2026-12-08T10:06:49+08:00', agreedAt: '2026-12-09T09:35:07+08:00',
    },
    {
      account: 'user_1026', channel: 'app',
      registeredAt: '2026-12-05T14:17:22+08:00', agreedAt: '2026-12-05T14:19:04+08:00',
    },
    {
      account: 'ops_audit02', channel: 'admin',
      registeredAt: '2026-12-02T11:34:13+08:00', agreedAt: '2026-12-03T10:15:29+08:00',
    },
    {
      account: 'user_1009', channel: 'app',
      registeredAt: '2026-11-28T20:48:12+08:00', agreedAt: '2026-11-30T17:52:36+08:00',
    },
    {
      account: 'ops_support01', channel: 'admin',
      registeredAt: '2026-11-25T09:21:55+08:00', agreedAt: '2026-11-26T09:04:45+08:00',
    },
    {
      account: 'user_1003', channel: 'app',
      agreedAt: '2026-11-22T15:45:53+08:00',
    },
  ].map((record, index) => ({
    ...record,
    id: `sample-${index + 1}`,
    policies: samplePolicies,
    source: sources.get(record.channel),
  }));

  function add(channel, account, policies, { registered = false } = {}) {
    const source = sources.get(channel);
    if (!source) throw new TypeError('未知的登录来源');
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    const id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    const agreedAt = new Date().toISOString();
    const record = { id, account, policies, channel, source, agreedAt };
    if (registered) {
      record.registeredAt = agreedAt;
    } else if (channel === 'app') {
      const existing = list().find(item => item.channel === channel && item.account === account
        && Number.isFinite(registrationTime(item)));
      if (existing) record.registeredAt = existing.registeredAt;
    }
    localStorage.setItem(prefix + id, JSON.stringify(record));
    return record;
  }

  function list() {
    const records = [...sampleRecords];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        const record = JSON.parse(localStorage.getItem(key));
        // Earlier records were written exclusively by the backend account login.
        const storedChannel = record?.channel
          ?? (record?.source === sources.get('admin') ? 'admin' : null);
        if (record && sources.has(storedChannel) && sources.get(storedChannel) === record.source
          && typeof record.account === 'string'
          && Array.isArray(record.policies) && record.policies.every(policy => typeof policy?.name === 'string')
          && Number.isFinite(Date.parse(record.agreedAt))) {
          records.push({ ...record, channel: storedChannel });
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
    }
    return records.sort((first, second) => {
      const registrationOrder = registrationTime(second) - registrationTime(first);
      return registrationOrder || Date.parse(second.agreedAt) - Date.parse(first.agreedAt);
    });
  }

  function registrationTime(record) {
    const time = typeof record.registeredAt === 'string' ? Date.parse(record.registeredAt) : NaN;
    return Number.isFinite(time) ? time : -Infinity;
  }

  function isLogKey(key) {
    return key === null || key.startsWith(prefix);
  }

  return { add, list, registrationTime, isLogKey };
})();
