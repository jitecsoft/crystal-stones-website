import fs from "node:fs";
const posts = JSON.parse(fs.readFileSync("marketing/instagram/posts.json", "utf8"));
const missing = posts.filter((p) => !fs.existsSync(`public${p.source}`)).map((p) => `${p.slug} -> ${p.source}`);
console.log(`posts: ${posts.length}, missing: ${missing.length ? missing.join(", ") : "none"}`);
