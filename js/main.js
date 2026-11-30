const menu = document.querySelector('.menu-toggle');
const links = document.querySelector('.nav-links');
menu?.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
});

const number = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const followers = document.querySelector('#followers');
const followersRange = document.querySelector('#followers-range');
const conversion = document.querySelector('#conversion');
const conversionRange = document.querySelector('#conversion-range');

function calculate() {
  if (!followers || !conversion) return;
  const audience = Math.max(0, Math.min(100000000, Number(followers.value) || 0));
  const rate = Math.max(0, Math.min(100, Number(conversion.value) || 0));
  const subscribers = Math.round(audience * rate / 100);
  const gross = subscribers * 9;
  const share = gross * .8;
  const afterFee = share - 99;
  document.querySelector('#subscribers').textContent = number.format(subscribers);
  document.querySelector('#gross').textContent = money.format(gross);
  document.querySelector('#share').textContent = money.format(share);
  document.querySelector('#net').textContent = money.format(afterFee);
  document.querySelector('#equation').textContent = `${number.format(audience)} × ${number.format(rate)}% × $9 × 80% = ${money.format(share)}`;
  followersRange.value = Math.min(audience, Number(followersRange.max));
  conversionRange.value = Math.min(rate, Number(conversionRange.max));
}

for (const [field, slider] of [[followers, followersRange], [conversion, conversionRange]]) {
  field?.addEventListener('input', calculate);
  slider?.addEventListener('input', () => {field.value = slider.value; calculate();});
}
calculate();

const contact = document.querySelector('#contact-form');
const topic = new URLSearchParams(window.location.search).get('topic');
const topicSelect = document.querySelector('#topic');
if (topicSelect && topic === 'creator') topicSelect.value = 'Founding creator partnership';
if (topicSelect && topic === 'lead') topicSelect.value = 'Founding Creator Partnerships Lead role';
function updateContactContext() {
  if (!topicSelect) return;
  const isLead = topicSelect.value === 'Founding Creator Partnerships Lead role';
  document.querySelectorAll('[data-creator-only]').forEach(field => { field.hidden = isLead; });
  const title = document.querySelector('#contact-title');
  const intro = document.querySelector('#contact-intro');
  const messageLabel = document.querySelector('#message-label');
  const sideTitle = document.querySelector('#contact-side-title');
  const sideIntro = document.querySelector('#contact-side-intro');
  if (title) title.textContent = isLead ? 'Help build the creator program.' : "Let's make your recipes part of their week.";
  if (intro) intro.textContent = isLead ? 'Tell us about your creator partnership experience and why the pilot role interests you.' : "Tell us about your content, your audience, and what you want to build. We'll follow up to talk through the fit.";
  if (messageLabel) messageLabel.textContent = isLead ? 'Your relevant experience and interest in the role' : 'What would you like to explore?';
  if (sideTitle) sideTitle.textContent = isLead ? 'Own the first creator relationships.' : 'Bring your audience closer to the table.';
  if (sideIntro) sideIntro.textContent = isLead ? 'Share examples of outreach, onboarding, and turning creator feedback into action.' : 'A recipe library, an engaged community, and a point of view on food are enough to start a conversation.';
}
topicSelect?.addEventListener('change', updateContactContext);
updateContactContext();
contact?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!contact.reportValidity()) return;
  const button = contact.querySelector('button[type=submit]');
  const status = document.querySelector('#form-status');
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch('https://formspree.io/f/maqlgzyn', {
      method: 'POST',
      headers: {'Accept': 'application/json'},
      body: new FormData(contact),
    });
    if (!response.ok) throw new Error(`Form service returned ${response.status}`);
    contact.reset();
    status.textContent = 'Thanks. Your message has been sent.';
  } catch (error) {
    status.textContent = 'The message could not be sent. Please try again.';
  } finally {
    button.disabled = false;
  }
});


// Homepage earnings tiers
document.querySelectorAll('.tiers button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tiers button').forEach(b => b.classList.toggle('on', b === btn));
    const n = Number(btn.dataset.n);
    const total = document.querySelector('#earn-total');
    const formula = document.querySelector('#earn-formula');
    if (total) total.textContent = money.format(Math.round(n * 9 * 0.8));
    if (formula) formula.textContent = `${number.format(n)} households × $9 × 80%`;
  });
});

// "See your app" live preview
(function seeYourApp() {
  const form = document.querySelector('#demo-form');
  if (!form) return;
  const SUPABASE_URL = 'https://xtgbmmiaareidjxsooqh.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh0Z2JtbWlhYXJlaWRqeHNvb3FoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwMDExMDMsImV4cCI6MjA5MDU3NzEwM30.72XwQavJJj_Ru7pxE0-46wsFUXBSe2GqSH3zmind138';
  const SAMPLES = [
    // The third value is a preview photo for the sample week. Sample recipes never transfer to sign up.
    ['Mon', 'Sheet Pan Chicken Fajitas', '/images/photos/sample-fajitas-480.jpg'], ['Tue', 'Creamy Tuscan Pasta', '/images/photos/sample-tuscan-pasta-480.jpg'],
    ['Wed', 'Turkey Taco Bowls', '/images/photos/sample-taco-bowl-480.jpg'], ['Thu', 'Honey Garlic Salmon', '/images/photos/sample-salmon-480.jpg'],
  ];
  const TONES = ['#E9D9C4', '#DCE3D3', '#EBD3C2', '#E9D9C4'];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu'];
  const state = { name: 'Little Kitchen Co.', color: '#1F6F6B', logo: null, mode: 'own', recipes: [] };
  const $ = sel => document.querySelector(sel);
  const brandInput = $('#demo-brand'), linksInput = $('#demo-links'), statusEl = $('#demo-status');

  // Darken a color until white text on it is readable (WCAG 4.5:1).
  function readable(hex) {
    let [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const lum = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    for (let i = 0; i < 20 && 1.05 / (0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b) + 0.05) < 4.5; i++) { r *= 0.9; g *= 0.9; b *= 0.9; }
    return '#' + [r, g, b].map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
  }
  function titleFromUrl(url) {
    try {
      const slug = new URL(url).pathname.split('/').filter(Boolean).pop() || '';
      const words = decodeURIComponent(slug).replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ').replace(/\b(recipe|easy|best)\b/gi, '').trim();
      return words ? words.replace(/\s+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()) : null;
    } catch { return null; }
  }
  // The logo and recipe links ride in the URL fragment, which browsers never send to a server.
  // The app reads it once on arrival and carries it through sign up.
  function handoffFragment() {
    const recipes = state.mode === 'own' ? state.recipes.map(r => ({ url: r.url, title: r.title })) : [];
    if (!state.logo && !recipes.length) return '';
    const json = JSON.stringify({ logo: state.logo || undefined, recipes: recipes.length ? recipes : undefined });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return '#demo=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  // Shrink an uploaded logo to at most 256px so it fits in the hand-off link.
  function shrinkLogo(dataUrl) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 256 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }
  function render() {
    const color = readable(state.color);
    const name = state.name.trim() || 'Your brand';
    $('#demo-name').textContent = name;
    $('#demo-name2').textContent = name;
    const avatar = $('#demo-avatar');
    avatar.style.background = color;
    avatar.innerHTML = '';
    if (state.logo) { const img = document.createElement('img'); img.src = state.logo; img.alt = ''; avatar.appendChild(img); }
    else avatar.textContent = name.charAt(0).toUpperCase();
    $('#demo-cta').style.background = color;
    const list = $('#demo-list');
    list.innerHTML = '';
    const rows = state.mode === 'own' && state.recipes.length
      ? state.recipes.map((r, i) => [DAYS[i], r.title, r.image])
      : SAMPLES.map(([d, t, img]) => [d, t, img]);
    rows.slice(0, 4).forEach(([day, title, image], i) => {
      const li = document.createElement('li');
      const thumb = document.createElement('span'); thumb.className = 'thumb'; thumb.style.background = TONES[i];
      if (image) { const img = document.createElement('img'); img.src = image; img.alt = ''; img.loading = 'lazy'; img.onerror = () => img.remove(); thumb.appendChild(img); }
      const text = document.createElement('div');
      const small = document.createElement('small'); small.textContent = day;
      const b = document.createElement('b'); b.textContent = title;
      text.append(small, b); li.append(thumb, text); list.appendChild(li);
    });
    const params = new URLSearchParams({ signup: 'creator', brand: name, color: state.color });
    $('#demo-start').href = 'https://createry.app/?' + params.toString() + handoffFragment();
  }
  brandInput.addEventListener('input', () => { state.name = brandInput.value; render(); });
  document.querySelectorAll('.swatch').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    state.color = btn.dataset.color; $('#demo-color').value = state.color; render();
  }));
  $('#demo-color').addEventListener('input', e => {
    document.querySelectorAll('.swatch').forEach(b => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
    state.color = e.target.value; render();
  });
  // Visible feedback for the logo picker. Upload, resize and hand-off behavior are unchanged.
  const logoStatus = $('#demo-logo-status');
  const logoHint = logoStatus ? logoStatus.textContent : '';
  function logoMessage(text, isError) {
    if (!logoStatus) return;
    logoStatus.textContent = text;
    logoStatus.classList.toggle('is-error', !!isError);
  }
  $('#demo-logo').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) { logoMessage(logoHint, false); return; }
    if (file.size > 3 * 1024 * 1024) { logoMessage('That file is over 3 MB. Please choose a smaller logo.', true); return; }
    const reader = new FileReader();
    reader.onerror = () => logoMessage("We couldn't read that file. Please try a PNG, JPG, WebP or SVG.", true);
    reader.onload = async () => {
      state.logo = await shrinkLogo(reader.result);
      if (state.logo) logoMessage('Logo added: ' + file.name, false);
      else logoMessage("We couldn't open that image. Please try a PNG, JPG, WebP or SVG.", true);
      render();
    };
    reader.readAsDataURL(file);
  });
  document.querySelectorAll('.seg button').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.seg button').forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
    state.mode = btn.dataset.mode;
    $('#demo-own').hidden = state.mode !== 'own';
    $('#demo-samples').hidden = state.mode === 'own';
    render();
  }));
  let timer;
  linksInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const urls = linksInput.value.split(/\s+/).filter(u => /^https?:\/\//i.test(u)).slice(0, 3);
      // Show titles from the links right away, then fill in real titles and photos if the preview service answers.
      state.recipes = urls.map(u => ({ url: u, title: titleFromUrl(u) || 'Your recipe', image: null }));
      render();
      if (!urls.length) { statusEl.textContent = 'We pull the title and photo from each link.'; return; }
      statusEl.textContent = 'Getting your recipes…';
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/preview-recipe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'apikey': SUPABASE_ANON_KEY },
          body: JSON.stringify({ urls }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        state.recipes = state.recipes.map(r => {
          const found = (data.recipes || []).find(x => x.url === r.url);
          return found && found.title ? { ...r, title: found.title, image: found.image || null } : r;
        });
        statusEl.textContent = 'Here they are. They will be waiting in your Recipes page after you sign up.';
      } catch {
        statusEl.textContent = 'Your links will be waiting in your Recipes page after you sign up.';
      }
      render();
    }, 600);
  });
  render();
})();
// Household journey: user-controlled step buttons. Each shows its screen; nothing advances on its own.
(function journeySteps() {
  const steps = [...document.querySelectorAll('.journey-steps button[aria-controls]')];
  if (!steps.length) return;
  function select(step) {
    steps.forEach(b => {
      const on = b === step;
      b.setAttribute('aria-pressed', String(on));
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
  }
  steps.forEach(b => b.addEventListener('click', () => select(b)));
})();

// Illustrative earnings calculator. Pure local arithmetic: nothing entered here is stored or sent.
// The 80%-of-gross illustration is shown only on local and deploy-preview hosts (release gate B3).
// Staging-only content (labeled illustrations, the unpublished Journal) shows on localhost and Netlify deploy previews only.
(function stagingGate() {
  const host = window.location.hostname;
  const staging = host === 'localhost' || host === '127.0.0.1' || /--createryweb\.netlify\.app$/.test(host);
  document.querySelectorAll('[data-staging-only]').forEach(el => { el.hidden = !staging; });
  document.querySelectorAll('[data-production-only]').forEach(el => { el.hidden = staging; });
})();

(function earningsCalculator() {
  const form = document.querySelector('#calc');
  if (!form) return;
  const host = window.location.hostname;
  const staging = host === 'localhost' || host === '127.0.0.1' || /--createryweb\.netlify\.app$/.test(host);
  document.querySelectorAll('[data-staging-only]').forEach(el => { el.hidden = !staging; });
  document.querySelectorAll('[data-production-only]').forEach(el => { el.hidden = staging; });
  const HOUSEHOLD_PRICE = 9, SHARE = 0.8, PLAN_MONTHLY = 99, PLAN_ANNUAL = 999;
  const audienceEl = form.querySelector('#calc-audience'), rateEl = form.querySelector('#calc-rate');
  const rateOut = form.querySelector('#calc-rate-out'), note = form.querySelector('#calc-audience-note');
  const noteText = note.textContent;
  const whole = new Intl.NumberFormat('en-US');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const signed = n => (n < 0 ? '−' : '') + usd.format(Math.abs(n));
  function update() {
    const raw = audienceEl.value.trim();
    const parsed = Number(raw);
    const valid = raw !== '' && Number.isFinite(parsed) && parsed >= 0 && Number.isInteger(parsed) && parsed <= 100000000;
    audienceEl.setAttribute('aria-invalid', String(!valid && raw !== ''));
    note.textContent = valid || raw === '' ? noteText : 'Enter a whole number from 0 to 100,000,000.';
    note.classList.toggle('is-error', !valid && raw !== '');
    const audience = valid ? parsed : 0;
    const rate = Math.min(10, Math.max(0, Number(rateEl.value) || 0));
    rateOut.textContent = (Number.isInteger(rate) ? rate : rate.toFixed(1)) + '%';
    const annual = form.querySelector('input[name=calc-billing]:checked')?.value === 'annual';
    const members = Math.floor(audience * rate / 100);
    const gross = members * HOUSEHOLD_PRICE;
    const share = gross * SHARE;
    const plan = annual ? PLAN_ANNUAL / 12 : PLAN_MONTHLY;
    const after = Math.round((share - plan) * 100) / 100;
    form.querySelector('#calc-members').textContent = whole.format(members);
    form.querySelector('#calc-gross').textContent = usd.format(gross);
    if (!staging || !form.querySelector('#calc-share')) return; // payout rows are not part of the production markup
    form.querySelector('#calc-share').textContent = usd.format(share);
    form.querySelector('#calc-after').textContent = signed(after) + (annual ? ' a month' : '');
    form.querySelector('#calc-annual').textContent = signed(after * 12);
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();
