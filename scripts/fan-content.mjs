import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export async function buildFanContent() {
  const source = await readFile('fan-content.json', 'utf8');
  const config = JSON.parse(source);
  const revision = createHash('sha256').update(source).digest('hex').slice(0, 12);
  const site = structuredClone(config);

  async function image(value, name, fallback) {
    if (value === fallback) return value;
    const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if (!match) throw new Error('Invalid image for ' + name);
    const filename = `fan-assets/${name}-${revision}.jpg`;
    await writeFile('dist/' + filename, Buffer.from(match[1], 'base64'));
    return filename;
  }

  for (const id of ['sooin', 'gawon', 'anna', 'narin', 'ella']) {
    const member = site.members[id];
    member.image = await image(member.image, id, `fan-assets/${id}.jpg`);
  }
  site.backgrounds.desktop = await image(site.backgrounds.desktop, 'desktop', 'fan-assets/group.jpg');
  site.backgrounds.mobile = await image(site.backgrounds.mobile, 'mobile', '');
  for (const block of site.layout || []) {
    if (block.type !== 'image' || !block.image) continue;
    if (!/^[a-z0-9-]+$/.test(block.id)) throw new Error('Invalid block ID');
    block.image = await image(block.image, block.id, '');
  }
  await writeFile('dist/fan-content.js', 'window.fanContent = ' + JSON.stringify(site) + ';\n');
  await writeFile('dist/editor-content.json', source);
  return revision;
}
