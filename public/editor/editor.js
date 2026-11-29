const form = document.getElementById('editor');
const settings = document.getElementById('settings');
const selector = document.getElementById('member');
const token = document.getElementById('token');
const status = document.getElementById('status');
const publish = form.querySelector('.publish');
const fields = [...form.querySelectorAll('[data-field]')];
const images = [...form.querySelectorAll('[data-image]')];
const repository = 'https://api.github.com/repos/brendenngo32-boop/meovv-latest';
const contentEndpoint = repository + '/contents/fan-content.json';
let original;
let publishedSource;
let draft;
let revision;
let pendingUploads = 0;

function previewImage(value) {
  return value.startsWith('data:') ? value : '../' + value;
}

function imageTarget(type, memberId = selector.value) {
  if (type === 'portrait') return [draft.members[memberId], 'image'];
  return [draft.backgrounds, type];
}

function showPreviews() {
  for (const control of images) {
    const type = control.dataset.image;
    const [record, field] = imageTarget(type);
    control.querySelector('img').src = previewImage(record[field] || draft.backgrounds.desktop);
  }
}

function showMember() {
  const member = draft.members[selector.value];
  for (const input of fields) input.value = member[input.dataset.field];
  showPreviews();
}

function currentContent() {
  return JSON.stringify(draft, null, 2) + '\n';
}

function updatePublish() {
  publish.disabled = pendingUploads > 0 || currentContent() === original;
}

function encode(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(base64) {
  const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function resizePhoto(file, type) {
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose an image under 25 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const limit = type === 'portrait' ? 800 : 1600;
    const budget = type === 'portrait' ? 75000 : 110000;
    const context = canvas.getContext('2d', { alpha: false });
    for (let scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height)); scale > 0; scale *= .78) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL('image/jpeg', .85);
      if (image.length <= budget) return image;
    }
    throw new Error('Could not resize this image.');
  } finally {
    bitmap.close();
  }
}

for (const control of images) {
  const { image: type } = control.dataset;
  const input = control.querySelector('input');
  const reset = control.querySelector('button');
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    const [record, field] = imageTarget(type);
    pendingUploads++;
    input.disabled = reset.disabled = true;
    updatePublish();
    status.hidden = false;
    status.textContent = 'Preparing image…';
    try {
      record[field] = await resizePhoto(file, type);
      status.textContent = 'Image ready to publish.';
      showPreviews();
    } catch (error) {
      status.textContent = error.message || 'Could not open this image.';
    } finally {
      pendingUploads--;
      input.disabled = reset.disabled = false;
      updatePublish();
    }
  });
  reset.addEventListener('click', () => {
    const [record, field] = imageTarget(type);
    record[field] = type === 'portrait' ? 'fan-assets/' + selector.value + '.jpg'
      : type === 'desktop' ? 'fan-assets/group.jpg' : '';
    showPreviews();
    updatePublish();
  });
}

for (const input of fields) {
  input.addEventListener('input', () => {
    const member = draft.members[selector.value];
    member[input.dataset.field] = input.value;
    selector.selectedOptions[0].textContent = member.name || selector.value;
    updatePublish();
  });
}
selector.addEventListener('change', showMember);

async function github(url, secret, method = 'GET', data) {
  const response = await fetch(url, {
    method, cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + secret,
      'Content-Type': 'application/json'
    },
    body: data && JSON.stringify(data)
  });
  if (response.status === 401 || response.status === 403 || response.status === 404) {
    throw new Error('GitHub denied access. Check that the token can write Contents in meovv-latest.');
  }
  if (response.status === 409 || response.status === 422) {
    throw new Error('GitHub could not save this revision. Check for newer edits before publishing again.');
  }
  if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status + '. Your edits are still open.');
  return response.json();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (publish.disabled || settings.disabled) return;
  status.hidden = false;
  const content = currentContent();
  if (new TextEncoder().encode(content).length > 900000) {
    status.textContent = 'The combined images are too large. Replace an image with a smaller file.';
    return;
  }
  const secret = token.value.trim();
  if (!secret) return;
  settings.disabled = true;
  status.textContent = 'Saving changes to GitHub…';
  try {
    const latest = await github(contentEndpoint + '?ref=main', secret);
    const latestContent = decode(latest.content);
    if (latestContent !== publishedSource && latest.sha !== revision) {
      throw new Error('Newer content already exists on GitHub. Keep this tab open to retain your draft and open a fresh editor once that deployment is live.');
    }
    const result = await github(contentEndpoint, secret, 'PUT', {
      message: 'Update MEOVV profiles and site images',
      content: encode(content), sha: latest.sha, branch: 'main'
    });
    revision = result.content.sha;
    original = content;
    publishedSource = content;
    token.value = '';
    status.textContent = 'Saved to GitHub. The live site will update when GitHub Pages finishes deploying. ';
    const link = document.createElement('a');
    link.href = 'https://github.com/brendenngo32-boop/meovv-latest/actions';
    link.textContent = 'View deployment';
    status.append(link);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    settings.disabled = false;
    updatePublish();
  }
});

async function load() {
  try {
    const response = await fetch('../editor-content.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load the published content.');
    publishedSource = await response.text();
    draft = JSON.parse(publishedSource);
    original = currentContent();
    for (const [id, member] of Object.entries(draft.members)) {
      selector.add(new Option(member.name, id));
    }
    showMember();
    updatePublish();
    settings.disabled = false;
    status.hidden = true;
  } catch (error) {
    status.textContent = error.message;
  }
}

load();
