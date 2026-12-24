import { tr } from "../../config/lang";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { NAME_MAX, nameError, tidy } from "../../config/profile";
import { enterPanel, isLogin, isRefused } from "../../view/panelDoor";
import { enter } from "../../view/profile";
import { passwordError } from "./password";

type FieldName = "first" | "last" | "password";
const NAMES: readonly FieldName[] = ["first", "last", "password"];
const NONE: Readonly<Record<FieldName, string>> = { first: "", last: "", password: "" };

/** Signing in or up: a name, a surname, a password. From one to the other what was typed stays. */
export function EnterForm({ how, onEntered, children }: { how: "login" | "register"; onEntered(): void; children: ReactNode }) {
  const form = useRef<HTMLFormElement>(null),
    [typed, setTyped] = useState(NONE),
    [errors, setErrors] = useState(NONE),
    [failed, setFailed] = useState({ how, text: "" }),
    [busy, setBusy] = useState(false),
    [shown, setShown] = useState(false),
    fresh = how === "register";

  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (busy) return;
    // (no surname: it may be a login of the page "Управление")
    const staff = !fresh && !tidy(typed.last) && isLogin(typed.first) && !!typed.password;
    const wrong = {
        first: nameError(typed.first, "first"),
        last: nameError(typed.last, "last"),
        password: passwordError(typed.password, fresh),
      },
      bad = staff ? undefined : NAMES.find((n) => wrong[n]);
    setErrors(staff ? NONE : wrong);
    setFailed({ how, text: "" });
    if (bad) return form.current?.querySelector<HTMLInputElement>(`[name=${bad}]`)?.focus();
    setBusy(true);
    try {
      if (staff) return await enterPanel(typed.first, typed.password); // (the window goes, and the map with it)
      await enter(how, { first: tidy(typed.first), last: tidy(typed.last), password: typed.password });
    } catch (x) {
      if (staff && isRefused(x)) setErrors({ ...NONE, last: wrong.last }); // (or a visitor who forgot theirs)
      setFailed({ how, text: x instanceof Error ? x.message : String(x) });
      setBusy(false);
      return;
    }
    onEntered(); // (the window goes, and this form with it)
  }
  const field = (name: FieldName, label: string, auto: string, more: ReactNode = null) => (
    <Field
      name={name}
      label={label}
      auto={auto}
      type={name === "password" && !shown ? "password" : "text"}
      value={typed[name]}
      error={errors[name]}
      focused={name === "first"}
      onType={(v) => {
        setTyped((t) => ({ ...t, [name]: v }));
        setErrors((all) => ({ ...all, [name]: "" }));
      }}
    >
      {more}
    </Field>
  );
  return (
    <form className="dr-form" ref={form} noValidate onSubmit={(e) => void submit(e)}>
      <div className="dr-two">
        {field("first", tr("Имя"), "given-name")}
        {field("last", tr("Фамилия"), "family-name")}
      </div>
      {field(
        "password",
        tr("Пароль"),
        fresh ? "new-password" : "current-password",
        <button type="button" className="dr-show" aria-pressed={shown} onClick={() => setShown(!shown)}>
          {shown ? tr("Скрыть") : tr("Показать")}
        </button>,
      )}
      <p className="dr-note">
        {fresh
          ? tr("На карте все увидят имя и первую букву фамилии. Пароль запомните: он нужен для входа с другого устройства.")
          : tr("Забыли пароль? Новый даст администратор.")}
      </p>
      <p className="dr-bad" role="alert">
        {failed.how === how && failed.text}
      </p>
      <button type="submit" className="dr-main" aria-disabled={busy}>
        {busy ? tr("Секунду…") : fresh ? tr("Создать аккаунт") : tr("Войти")}
      </button>
      {children}
    </form>
  );
}

interface FieldProps {
  name: FieldName;
  label: string;
  auto: string;
  type: "text" | "password";
  value: string;
  error: string;
  focused: boolean;
  onType(v: string): void;
  children: ReactNode;
}
function Field({ name, label, auto, type, value, error, focused, onType, children }: FieldProps) {
  const id = useId();
  return (
    <div className="dr-field">
      <label htmlFor={id}>{label}</label>
      <div className="dr-input">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          maxLength={name === "password" ? 100 : NAME_MAX}
          autoComplete={auto}
          data-focus={focused || undefined}
          autoCapitalize={name === "password" ? "none" : "words"}
          spellCheck={false}
          required
          aria-invalid={error !== ""}
          aria-describedby={`${id}-err`}
          onChange={(e) => onType(e.target.value)}
        />
        {children}
      </div>
      <small className="dr-err" id={`${id}-err`} role="alert">
        {error}
      </small>
    </div>
  );
}
