import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const { default: sharp } = await import("sharp");
const UA = "CrystalStonesWebsiteBot/1.0 (https://crystalstones.co.in)";
const dir = "public/images/catalogue/application-scenes";
fs.mkdirSync(dir, { recursive: true });

const pexels = [
  ["interior-dark-kitchen", 6538943],
  ["exterior-stone-facade", 36688004],
  ["exterior-granite-facade", 11631278],
  ["exterior-sandstone-facade", 39257923],
  ["raw-block-granite", 39259833],
  ["raw-block-onyx", 40428164],
];
const commons = [
  ["raw-block-marble", "File:Blocks of marble in Carrara marble quarry 6386.jpg"],
  ["raw-block-sandstone", "File:Large Sandstone Block, Battersby Sandstone Quarry - geograph.org.uk - 784061.jpg"],
  ["raw-block-travertine", "File:Kalktuff-Block Schloss-Tuebingen 2.jpg"],
  ["raw-block-quartzite", "File:Quartzite & slate (Baraboo Quartzite, upper Paleoproterozoic, ~1.7 Ga; Van Hise Rock, just north of Rock Springs, Wisconsin, USA) 6 (45488895945).jpg"],
];

async function save(name, buf) {
  const webp = await sharp(buf).resize(1600, null, { withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  fs.writeFileSync(path.join(dir, `${name}.webp`), webp);
  console.log(`${name}.webp — ${(webp.length / 1024).toFixed(0)} KB`);
}

for (const [name, id] of pexels) {
  const tmp = path.join(os.tmpdir(), `fin-${id}.jpg`);
  execFileSync("curl.exe", ["-sL", "-o", tmp, `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1600`], { timeout: 90000 });
  await save(name, fs.readFileSync(tmp)); fs.unlinkSync(tmp);
}

for (const [name, title] of commons) {
  const url = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({ action: "query", titles: title, prop: "imageinfo", iiprop: "url", iiurlwidth: "1600", format: "json", origin: "*" })}`;
  const j = await fetch(url, { headers: { "User-Agent": UA } }).then((r) => r.json());
  const thumb = Object.values(j?.query?.pages ?? {})[0]?.imageinfo?.[0]?.thumburl;
  if (!thumb) { console.error(`no url for ${title}`); continue; }
  const buf = Buffer.from(await fetch(thumb, { headers: { "User-Agent": UA } }).then((r) => r.arrayBuffer()));
  await save(name, buf);
}
