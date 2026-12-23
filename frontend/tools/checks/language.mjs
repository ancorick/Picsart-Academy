// The site's two languages: a newcomer has it in English, with no Russian word left anywhere on it; chosen in the settings,
// the other one stays. (The rest of the checks have the site in Russian: lib/chrome.mjs.)
import { sleep } from "../lib/chrome.mjs";

/** Russian words in the page, its hidden panels too, but for the language's own name. */
const RUSSIAN = `(() => {
  const all = new Set(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), is = s => /[а-яё]/i.test(s ?? "");
  for (let n; (n = walk.nextNode()); )
    if (n.nodeType === 3) is(n.data) && n.parentElement.tagName !== "SCRIPT" && all.add(n.data.trim());
    else for (const a of ["title", "aria-label", "placeholder"]) is(n.getAttribute(a)) && all.add(n.getAttribute(a));
  all.delete("Русский");
  return [...all];
})()`;

export default [
  {
    name: "the language",
    url: "&english",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const press = async what => {
          await p.eval(`document.querySelector(${JSON.stringify(what)}).click(); 1`);
          await sleep(500);
        },
        left = [];
      const look = async () => left.push(...(await p.json(RUSSIAN)).filter(t => !/Проверкин|Гость/.test(t)));
      await look();
      for (const what of ["#logs-btn", "#time-btn", "#settings-btn", ".hud [data-act=admin]"]) {
        await press(what);
        await look();
      }
      // (the schedule made up for the checks has teachers and groups with Russian names)
      const names = /^[А-ЯЁ][а-яё]+ [А-ЯЁ][а-яё]+$/,
        words = [...new Set(left)].filter(t => !names.test(t) && !/[А-ЯЁ][а-яё]+ [А-ЯЁ][а-яё]+/.test(t));
      report("a newcomer has the site in English", (await p.eval(`document.documentElement.lang`)) === "en" && !words.length, words);
      await press("#settings-btn");
      await press(`[data-open="language"]`);
      await p.picture(p.out("language.png"));
      await p.eval(`document.querySelector('[data-lang="ru"]').click(); 1`);
      await sleep(1000);
      await p.ready();
      const now = await p.json(`({ lang: document.documentElement.lang, kept: localStorage.getItem("office-lang"), title: document.querySelector("#settings-btn").title })`);
      report("Russian chosen in the settings: the site is in it, and it is kept", now.lang === "ru" && now.kept === "ru" && now.title === "Настройки", now);
    },
  },
  {
    name: "the language: manage",
    path: "admin/",
    url: "&english",
    service: true,
    sites: ["new"],
    async run(p, report) {
      const shown = what => p.waitFor(() => p.eval(`document.querySelector(${JSON.stringify(what)})?.hidden === false`).catch(() => false), Boolean, 15000);
      await shown("#login");
      const left = await p.json(RUSSIAN);
      await p.eval(`for (const [n, v] of [["login", "admin"], ["password", "only-for-this-check"]]) {
        const el = document.querySelector("#login [name=" + n + "]");
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      } document.querySelector("#login [type=submit]").click(); 1`);
      await shown("#panel");
      const tabs = await p.json(`[...document.querySelectorAll(".tabs [data-tab]")].map(b => b.dataset.tab)`);
      for (const tab of tabs) {
        await p.eval(`document.querySelector('.tabs [data-tab="${tab}"]').click(); 1`);
        await sleep(700);
        left.push(...(await p.json(RUSSIAN)));
        await p.picture(p.out(`language-manage-${tab}.png`));
      }
      // (the made-up schedule's and the staff's names are Russian)
      const words = [...new Set(left)].filter(t => !/[А-ЯЁ][а-яё]+ [А-ЯЁ][а-яё]+/.test(t));
      report("the page Manage is in English, all its tabs", tabs.length > 3 && !words.length, { tabs, words });
    },
  },
];
