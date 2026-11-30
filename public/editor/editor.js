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

const frame = document.getElementById('preview');
const blockList = document.getElementById('block-list');
const blockFields = document.getElementById('block-fields');
const memberOrder = document.getElementById('member-order');
const carouselTitle = document.getElementById('carousel-title');
const carouselIntro = document.getElementById('carousel-intro');
const blockTypes = document.getElementById('block-types');
const blockNames = { hero: 'Homepage banner', footer: 'Footer', discography: 'Discography', text: 'Text', image: 'Image', button: 'Button', video: 'YouTube video' };
let selectedBlock = '';
let draggedBlock = '';
let previewScheduled = false;

function sendPreview() {
  if (!draft || previewScheduled) return;
  previewScheduled = true;
  requestAnimationFrame(() => {
    previewScheduled = false;
    frame.contentWindow?.postMessage({ type: 'fan-preview', config: draft, selected: selectedBlock }, location.origin);
  });
}

function button(text, command, label = text) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = text;
  control.setAttribute('aria-label', label);
  control.addEventListener('click', command);
  return control;
}

function moveItem(items, from, to) {
  items.splice(to, 0, items.splice(from, 1)[0]);
}

function moveButtons(items, index, name, update) {
  return [-1, 1].map(direction => {
    const up = direction < 0;
    const control = button(up ? '↑' : '↓', () => {
      moveItem(items, index, index + direction);
      update();
      updatePublish();
    }, 'Move ' + name + (up ? ' up' : ' down'));
    control.disabled = index + direction < 0 || index + direction >= items.length;
    return control;
  });
}

function drawBlockList() {
  blockList.replaceChildren();
  draft.layout.forEach((block, index) => {
    const row = document.createElement('li');
    const name = block.title || blockNames[block.type];
    const pick = button(name + (block.hidden ? ' (hidden)' : ''), () => selectBlock(block.id));
    pick.setAttribute('aria-pressed', String(block.id === selectedBlock));
    row.draggable = true;
    row.addEventListener('dragstart', event => {
      draggedBlock = block.id;
      event.dataTransfer.setData('text/plain', block.id);
      event.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragover', event => {
      if (draggedBlock) event.preventDefault();
    });
    row.addEventListener('dragend', () => { draggedBlock = ''; });
    row.addEventListener('drop', event => {
      event.preventDefault();
      const from = draft.layout.findIndex(item => item.id === draggedBlock);
      if (from < 0) return;
      moveItem(draft.layout, from, index);
      draggedBlock = '';
      drawBlockList();
      updatePublish();
    });
    row.append(pick, ...moveButtons(draft.layout, index, name, drawBlockList));
    blockList.append(row);
  });
}

function blockInput(block, key, label, { multiline = false, max = 160 } = {}) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const input = document.createElement(multiline ? 'textarea' : 'input');
  if (multiline) input.rows = 4;
  input.maxLength = max;
  input.value = block[key] || '';
  input.addEventListener('input', () => {
    block[key] = input.value;
    if (key === 'title') drawBlockList();
    updatePublish();
  });
  wrapper.append(input);
  blockFields.append(wrapper);
}

function blockImage(block) {
  const wrapper = document.createElement('label');
  wrapper.textContent = 'Upload image';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  wrapper.append(input);
  blockFields.append(wrapper);
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    input.disabled = true;
    pendingUploads++;
    updatePublish();
    status.hidden = false;
    status.textContent = 'Preparing image…';
    try {
      block.image = await resizePhoto(file, 'desktop');
      status.textContent = 'Image ready to publish.';
      if (selectedBlock === block.id) selectBlock(block.id);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      input.disabled = false;
      pendingUploads--;
      updatePublish();
    }
  });
  if (block.image) blockFields.append(button('Remove image', () => {
    delete block.image;
    selectBlock(block.id);
    updatePublish();
  }));
}

function selectBlock(id) {
  selectedBlock = id;
  drawBlockList();
  blockFields.replaceChildren();
  const block = draft.layout.find(item => item.id === id);
  sendPreview();
  if (!block) return;

  if (block.type === 'hero') blockInput(block, 'button', 'Member button text');
  else if (block.type === 'footer') blockInput(block, 'text', 'Footer text');
  else {
    blockInput(block, 'title', 'Heading');
    if (block.type === 'text') blockInput(block, 'text', 'Text', { multiline: true, max: 3000 });
    if (block.type === 'button') blockInput(block, 'text', 'Button label');
    if (block.type === 'button' || block.type === 'video') blockInput(block, 'url', 'Destination URL', { max: 1000 });
    if (block.type === 'image') {
      blockImage(block);
      blockInput(block, 'alt', 'Image description');
    }
  }

  const actions = document.createElement('div');
  actions.className = 'block-actions';
  actions.append(
    button(block.hidden ? 'Show' : 'Hide', () => {
      block.hidden = !block.hidden;
      selectBlock(id);
      updatePublish();
    }),
    button('Remove block', () => {
      draft.layout = draft.layout.filter(item => item.id !== id);
      selectBlock(draft.layout[0]?.id || '');
      updatePublish();
    })
  );
  blockFields.append(actions);
}

function drawMemberOrder() {
  memberOrder.replaceChildren();
  draft.carousel.order.forEach((id, index) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = draft.members[id].name;
    row.append(name, ...moveButtons(draft.carousel.order, index, name.textContent, drawMemberOrder));
    memberOrder.append(row);
  });
}

function startBuilder() {
  draft.layout ??= window.defaultFanLayout();
  draft.carousel ??= window.defaultCarousel();
  carouselTitle.value = draft.carousel.title;
  carouselIntro.value = draft.carousel.intro;
  drawMemberOrder();
  selectBlock(draft.layout[0]?.id || '');
}

document.getElementById('add-block').addEventListener('click', () => {
  const type = blockTypes.value;
  const builtin = window.defaultFanLayout().find(item => item.type === type);
  if (builtin && draft.layout.some(item => item.type === type)) {
    selectBlock(builtin.id);
    return;
  }
  const block = builtin || { id: 'block-' + crypto.randomUUID(), type, title: '',
    ...(type === 'text' ? { text: 'Add your text here' } :
      type === 'button' ? { text: 'Meet the members', url: '#members' } : {}) };
  const index = draft.layout.findIndex(item => item.type === 'footer');
  if (type === 'hero') draft.layout.unshift(block);
  else draft.layout.splice(index < 0 ? draft.layout.length : index, 0, block);
  selectBlock(block.id);
  updatePublish();
});

for (const [input, key] of [[carouselTitle, 'title'], [carouselIntro, 'intro']]) {
  input.addEventListener('input', () => {
    draft.carousel[key] = input.value;
    updatePublish();
  });
}

document.getElementById('mobile-preview').addEventListener('change', event => {
  frame.classList.toggle('mobile-preview', event.target.checked);
});
frame.addEventListener('load', sendPreview);
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'fan-select') return;
  if (draft?.layout.some(block => block.id === event.data.id)) selectBlock(event.data.id);
});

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
  sendPreview();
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
    if (input.dataset.field === "name") drawMemberOrder();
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
  const invalidBlock = draft.layout.find(block => !block.hidden && (
    (block.type === 'button' && (!block.text?.trim() || !window.fanLink(block.url))) ||
    (block.type === 'video' && !window.fanVideo(block.url)) ||
    (block.type === 'image' && !block.image)
  ));
  if (invalidBlock) {
    selectBlock(invalidBlock.id);
    status.textContent = 'Finish setting up the selected block or hide it before publishing.';
    return;
  }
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
    startBuilder();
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
