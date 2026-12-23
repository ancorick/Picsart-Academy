// The office's service (backend/) beside the site: every address under /service comes here (vercel.json). The host makes a
// function of what lies in this folder; the service itself is put into one file by `npm --prefix backend run build`.
export { default } from "../backend/dist/service.mjs";
