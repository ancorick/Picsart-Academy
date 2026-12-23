import { tr } from "../../config/lang";
import { type FormEvent, useRef, useState } from "react";
import { makeOnce } from "./once";
import { signIn, signInDemo } from "./session";
import { messageOf } from "./tell";

// Stays in the page, only hidden: the card folds away by a transition of `display` (style/glass.css).
export function LoginForm({ hidden, demo }: { hidden: boolean; demo: boolean }) {
  const [error, setError] = useState(""),
    [once] = useState(makeOnce),
    login = useRef<HTMLInputElement>(null),
    password = useRef<HTMLInputElement>(null);

  async function enter(way: () => Promise<void>): Promise<void> {
    await once("enter", async () => {
      setError("");
      try {
        await way();
      } catch (e) {
        setError(messageOf(e));
      }
    });
  }
  function submit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const form = e.currentTarget;
    void enter(async () => {
      await signIn(login.current?.value ?? "", password.current?.value ?? "");
      form.reset();
    });
  }

  return (
    <form className="card login" id="login" hidden={hidden} onSubmit={submit}>
      <h2>{tr("Вход")}</h2>
      <label>
        {tr("Логин")} <input ref={login} name="login" autoComplete="username" required />
      </label>
      <label>
        {tr("Пароль")} <input ref={password} name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit">{tr("Войти")}</button>
      <div className="demo" id="demo" hidden={!demo}>
        <button type="button" className="ghost" id="demo-login" onClick={() => void enter(signInDemo)}>
          {tr("Быстрый вход как администратор")}
        </button>
        <p className="note">{tr("Демо-версия: вход без пароля.")}</p>
      </div>
      <p className="error" role="alert">
        {error}
      </p>
    </form>
  );
}
