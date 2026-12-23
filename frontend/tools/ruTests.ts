// The tests know the site's words in Russian, the language the code is written in; the English is lang.test.ts' to look at.
(globalThis as { officeLang?: string }).officeLang = "ru";
