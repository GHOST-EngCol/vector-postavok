// Заполняет index.html (RU) и ky/index.html (KG) готовым текстом из объекта T,
// чтобы поисковики и ИИ-ассистенты видели содержимое без запуска JavaScript.
// Запуск после правки текстов:  node tools/prerender.js   (нужен Playwright)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "index.html");
const BASE = "https://ghost-engcol.github.io/vector-postavok/";

(async () => {
  const browser = await chromium.launch();
  const out = {};
  for (const l of ["ru", "ky"]) {
    const page = await browser.newPage({ colorScheme: "light" });
    await page.route(/^https?:/, r => r.abort());
    await page.goto("file://" + SRC);
    out[l] = await page.evaluate(({ l, BASE }) => {
      document.querySelector(`.lang button[data-l="${l}"]`).click();
      const h = document.documentElement;
      h.removeAttribute("data-theme");
      const url = BASE + (l === "ky" ? "ky/" : "");
      const set = (sel, v) => document.querySelector(sel).setAttribute(sel.startsWith("link") ? "href" : "content", v);
      set('link[rel="canonical"]', url);
      set('meta[property="og:url"]', url);
      set('meta[property="og:title"]', document.title);
      set('meta[property="og:description"]', document.querySelector('meta[name="description"]').content);
      set('meta[property="og:locale"]', l === "ky" ? "ky_KG" : "ru_RU");
      set('meta[property="og:locale:alternate"]', l === "ky" ? "ru_RU" : "ky_KG");
      return "<!DOCTYPE html>\n" + h.outerHTML + "\n";
    }, { l, BASE });
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(SRC, out.ru);
  fs.mkdirSync(path.join(ROOT, "ky"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "ky", "index.html"), out.ky);
  console.log("ok: index.html, ky/index.html");
})();
