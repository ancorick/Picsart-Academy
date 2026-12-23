import { tr, trAny } from "../../config/lang";
import { LoginForm } from "./LoginForm";
import { Panel } from "./Panel";
import { signOut, useSession } from "./session";

export function AdminPage() {
  const { phase, boot, meta, me } = useSession();
  return (
    <>
      <header className="top">
        <a className="back" href="../">
          {tr("← Карта")}
        </a>
        <b>{tr("Управление офисом")}</b>
        <span className="who" id="who">
          {me ? `${trAny(me.account.name)} · ${me.account.role === "admin" ? tr("администратор") : tr("учитель")}` : ""}
        </span>
        <button type="button" className="ghost" id="logout" hidden={!me} onClick={signOut}>
          {tr("Выйти")}
        </button>
      </header>
      <main id="app">
        <p className="note" id="boot" hidden={phase !== "boot"}>
          {boot}
        </p>
        <LoginForm hidden={phase !== "login"} demo={!!meta?.demo} />
        {phase === "panel" && me && meta && <Panel key={me.account.id} me={me} meta={meta} />}
      </main>
    </>
  );
}
