const STORAGE_KEY = 'nfc_card_config_v1';
const TOKEN_KEY = 'nfc_github_token';
const GITHUB_REPO = (() => {
  const host = window.location.hostname;
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  if (host.endsWith('.github.io') && pathParts.length > 0) {
    return `${host.replace('.github.io', '')}/${pathParts[0]}`;
  }
  return 'bunyoooooo/nfc-business-card';
})();
const GITHUB_BRANCH = 'master';

const DEFAULT_CONFIG = {
  password: '1234',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
  name: 'Islomjon Mamatqulov',
  subtitle: 'PERSONAL CARD',
  buttonText: 'CONTACT ME',
  footer: 'DIGITAL NFC TECHNOLOGY',
  design: {
    accent: '#f2c94c',
    bgColor: '#09090b',
    cardBg: '#131317',
    textColor: '#ffffff',
    cardRadius: 24,
    avatarGlow: 28
  },
  contacts: [
    {
      type: 'phone',
      label: 'TELEFON RAQAMI',
      value: '+998 92 010 07 01',
      url: 'tel:+998920100701'
    },
    {
      type: 'instagram',
      label: 'INSTAGRAM',
      value: '@islomsvibe',
      url: 'https://instagram.com/islomsvibe'
    },
    {
      type: 'telegram',
      label: 'TELEGRAM',
      value: '@islom0701',
      url: 'https://t.me/islom0701'
    }
  ]
};

const ICONS = {
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
  telegram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
  email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  website: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`
};

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_CONFIG),
      ...parsed,
      design: { ...DEFAULT_CONFIG.design, ...(parsed.design || {}) },
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : structuredClone(DEFAULT_CONFIG.contacts)
    };
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

let config = loadConfig();

async function initConfig() {
  try {
    const res = await fetch(`./config.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const remote = await res.json();
      config = {
        ...structuredClone(DEFAULT_CONFIG),
        ...remote,
        design: { ...DEFAULT_CONFIG.design, ...(remote.design || {}) },
        contacts: Array.isArray(remote.contacts) ? remote.contacts : structuredClone(DEFAULT_CONFIG.contacts)
      };
      saveConfig();
    }
  } catch {
    // Используем локальный кэш, если нет сети
  }
  renderCard();
}

function saveConfig() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

async function syncToGithub(newConfig) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return { ok: false, reason: 'no_token' };

  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/config.json`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json'
  };

  let sha = undefined;
  const getRes = await fetch(`${apiUrl}?ref=${GITHUB_BRANCH}`, { headers });
  if (getRes.ok) {
    const fileData = await getRes.json();
    sha = fileData.sha;
  }

  const jsonStr = JSON.stringify(newConfig, null, 2);
  const contentBase64 = btoa(unescape(encodeURIComponent(jsonStr)));

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: 'Update NFC card config from admin panel',
      content: contentBase64,
      branch: GITHUB_BRANCH,
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const err = await putRes.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${putRes.status}`);
  }
  return { ok: true };
}

function applyDesign() {
  const root = document.documentElement;
  root.style.setProperty('--accent', config.design.accent);
  root.style.setProperty('--accent-dark', config.design.accent);
  root.style.setProperty('--bg-color', config.design.bgColor);
  root.style.setProperty('--card-bg', config.design.cardBg);
  root.style.setProperty('--text-color', config.design.textColor);
  root.style.setProperty('--card-radius', `${config.design.cardRadius}px`);
  root.style.setProperty('--avatar-glow', `${config.design.avatarGlow}px`);
}

function renderCard() {
  applyDesign();
  document.getElementById('cardAvatar').src = config.avatar;
  document.getElementById('cardName').textContent = config.name;
  document.getElementById('cardSubtitle').textContent = config.subtitle;
  document.getElementById('contactBtnText').textContent = config.buttonText;
  document.getElementById('cardFooter').textContent = config.footer;

  const list = document.getElementById('contactsList');
  list.innerHTML = '';

  config.contacts.forEach((item) => {
    const a = document.createElement('a');
    a.className = 'contact-item';
    a.href = item.url || '#';
    if (item.url && item.url.startsWith('http')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }

    a.innerHTML = `
      <div class="contact-icon">${ICONS[item.type] || ICONS.website}</div>
      <div class="contact-info">
        <span class="contact-label">${escapeHtml(item.label)}</span>
        <span class="contact-value">${escapeHtml(item.value)}</span>
      </div>
    `;
    list.appendChild(a);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Скачивание vCard (.vcf) при нажатии CONTACT ME
document.getElementById('saveContactBtn').addEventListener('click', () => {
  const phoneContact = config.contacts.find((c) => c.type === 'phone');
  const emailContact = config.contacts.find((c) => c.type === 'email');
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${config.name}`,
    `TITLE:${config.subtitle}`,
    phoneContact ? `TEL;TYPE=CELL:${phoneContact.value}` : '',
    emailContact ? `EMAIL:${emailContact.value}` : '',
    'END:VCARD'
  ]
    .filter(Boolean)
    .join('\n');

  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${config.name.replace(/\s+/g, '_')}.vcf`;
  link.click();
  URL.revokeObjectURL(url);
});

// Логика 3 нажатий на аватарку
let avatarClicks = 0;
let clickTimer = null;

document.getElementById('avatarTrigger').addEventListener('click', () => {
  avatarClicks += 1;
  clearTimeout(clickTimer);

  if (avatarClicks >= 3) {
    avatarClicks = 0;
    openPasswordModal();
    return;
  }

  clickTimer = setTimeout(() => {
    avatarClicks = 0;
  }, 1500);
});

// Модальное окно пароля
const passwordModal = document.getElementById('passwordModal');
const passwordInput = document.getElementById('adminPasswordInput');
const passwordError = document.getElementById('passwordError');

function openPasswordModal() {
  passwordInput.value = '';
  passwordError.textContent = '';
  passwordModal.classList.add('open');
  setTimeout(() => passwordInput.focus(), 50);
}

document.getElementById('closePasswordModal').addEventListener('click', () => {
  passwordModal.classList.remove('open');
});

document.getElementById('passwordForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (passwordInput.value === config.password) {
    passwordModal.classList.remove('open');
    openAdminModal();
  } else {
    passwordError.textContent = 'Неверный пароль';
  }
});

// Панель администратора
const adminModal = document.getElementById('adminModal');
let draftContacts = [];

function openAdminModal() {
  document.getElementById('editAvatarUrl').value = config.avatar;
  document.getElementById('editName').value = config.name;
  document.getElementById('editSubtitle').value = config.subtitle;
  document.getElementById('editBtnText').value = config.buttonText;
  document.getElementById('editFooter').value = config.footer;

  document.getElementById('editAccentColor').value = config.design.accent;
  document.getElementById('editBgColor').value = config.design.bgColor;
  document.getElementById('editCardBgColor').value = config.design.cardBg;
  document.getElementById('editTextColor').value = config.design.textColor;
  document.getElementById('editCardRadius').value = config.design.cardRadius;
  document.getElementById('radiusValue').textContent = config.design.cardRadius;
  document.getElementById('editAvatarGlow').value = config.design.avatarGlow;
  document.getElementById('glowValue').textContent = config.design.avatarGlow;
  document.getElementById('editGithubToken').value = localStorage.getItem(TOKEN_KEY) || '';
  document.getElementById('editNewPassword').value = '';

  draftContacts = structuredClone(config.contacts);
  renderAdminContacts();
  adminModal.classList.add('open');
}

document.getElementById('closeAdminModal').addEventListener('click', () => {
  adminModal.classList.remove('open');
});

// Переключение вкладок
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Загрузка аватарки с устройства
document.getElementById('editAvatarFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById('editAvatarUrl').value = reader.result;
  };
  reader.readAsDataURL(file);
});

// Ползунки дизайна
document.getElementById('editCardRadius').addEventListener('input', (e) => {
  document.getElementById('radiusValue').textContent = e.target.value;
});

document.getElementById('editAvatarGlow').addEventListener('input', (e) => {
  document.getElementById('glowValue').textContent = e.target.value;
});

// Редактор контактов
function renderAdminContacts() {
  const container = document.getElementById('adminContactsList');
  container.innerHTML = '';

  draftContacts.forEach((contact, index) => {
    const card = document.createElement('div');
    card.className = 'admin-contact-card';
    card.innerHTML = `
      <div class="admin-contact-row">
        <select class="input-field" data-field="type" data-idx="${index}">
          <option value="phone" ${contact.type === 'phone' ? 'selected' : ''}>Телефон</option>
          <option value="instagram" ${contact.type === 'instagram' ? 'selected' : ''}>Instagram</option>
          <option value="telegram" ${contact.type === 'telegram' ? 'selected' : ''}>Telegram</option>
          <option value="email" ${contact.type === 'email' ? 'selected' : ''}>Email</option>
          <option value="website" ${contact.type === 'website' ? 'selected' : ''}>Сайт</option>
        </select>
        <button type="button" class="danger-btn" data-remove="${index}">Удалить</button>
      </div>
      <input type="text" class="input-field" placeholder="Подпись (напр. INSTAGRAM)" value="${escapeHtml(contact.label)}" data-field="label" data-idx="${index}" />
      <input type="text" class="input-field" placeholder="Текст (напр. @username)" value="${escapeHtml(contact.value)}" data-field="value" data-idx="${index}" />
      <input type="text" class="input-field" placeholder="Ссылка (https://... или tel:...)" value="${escapeHtml(contact.url)}" data-field="url" data-idx="${index}" />
    `;
    container.appendChild(card);
  });

  container.querySelectorAll('[data-field]').forEach((el) => {
    el.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      draftContacts[idx][field] = e.target.value;
    });
  });

  container.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const idx = Number(e.target.dataset.remove);
      draftContacts.splice(idx, 1);
      renderAdminContacts();
    });
  });
}

document.getElementById('addContactBtn').addEventListener('click', () => {
  draftContacts.push({
    type: 'website',
    label: 'WEBSITE',
    value: 'example.com',
    url: 'https://example.com'
  });
  renderAdminContacts();
});

// Сохранение изменений из админки
document.getElementById('saveAdminBtn').addEventListener('click', async () => {
  const saveBtn = document.getElementById('saveAdminBtn');
  const tokenVal = document.getElementById('editGithubToken').value.trim();
  if (tokenVal) {
    localStorage.setItem(TOKEN_KEY, tokenVal);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }

  config.avatar = document.getElementById('editAvatarUrl').value.trim() || DEFAULT_CONFIG.avatar;
  config.name = document.getElementById('editName').value.trim() || DEFAULT_CONFIG.name;
  config.subtitle = document.getElementById('editSubtitle').value.trim();
  config.buttonText = document.getElementById('editBtnText').value.trim() || 'CONTACT ME';
  config.footer = document.getElementById('editFooter').value.trim();

  config.design.accent = document.getElementById('editAccentColor').value;
  config.design.bgColor = document.getElementById('editBgColor').value;
  config.design.cardBg = document.getElementById('editCardBgColor').value;
  config.design.textColor = document.getElementById('editTextColor').value;
  config.design.cardRadius = Number(document.getElementById('editCardRadius').value);
  config.design.avatarGlow = Number(document.getElementById('editAvatarGlow').value);

  const newPass = document.getElementById('editNewPassword').value.trim();
  if (newPass) {
    config.password = newPass;
  }

  config.contacts = draftContacts;
  saveConfig();
  renderCard();

  if (tokenVal) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Публикация на сайт...';
    try {
      await syncToGithub(config);
      adminModal.classList.remove('open');
      alert('Сохранено! Изменения появятся у всех через ~30–60 секунд.');
    } catch (err) {
      alert(`Сохранено локально, но ошибка GitHub: ${err.message}`);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Сохранить изменения';
    }
  } else {
    adminModal.classList.remove('open');
    alert('Сохранено только на этом устройстве. Чтобы изменения видели все, вставьте GitHub Token во вкладке «Доступ».');
  }
});

// Сброс к стандартному дизайну
document.getElementById('resetDefaultsBtn').addEventListener('click', () => {
  config = structuredClone(DEFAULT_CONFIG);
  saveConfig();
  renderCard();
  adminModal.classList.remove('open');
});

initConfig();
