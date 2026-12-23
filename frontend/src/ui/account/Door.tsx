// The window over the map where a visitor is let in: a word to a newcomer whose person is not on the map, signing in,
// signing up, one's own account. Opened by the store's `door`; what it does is view/profile.ts's.
import { tr } from "../../config/lang";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { fullName } from "../../config/profile";
import { isNewcomer, leaveAccount, showMe } from "../../view/profile";
import { office, setOffice, useOffice, type Door as Page, type OfficeState } from "../../view/store";
import { ICONS, IconButton } from "../wardrobe/Icon";
import { EnterForm } from "./EnterForm";
import { Three } from "./Three";
import { useInvite } from "./invite";

const TITLES: Readonly<Record<Page, string>> = {
  invite: tr("Впервые у нас?"),
  login: tr("Вход в аккаунт"),
  register: tr("Новый аккаунт"),
  me: tr("Аккаунт"),
};
const STATE: Readonly<Record<NonNullable<OfficeState["mine"]>, string>> = {
  approved: tr("Ваш персонаж на карте."),
  pending: tr("Заявка ждёт решения администратора."),
  declined: tr("Администратор отклонил заявку. Измените персонажа и отправьте её снова."),
  removed: tr("Администратор удалил вашего персонажа. Можно создать нового."),
};
const go = (door: Page | null): void => setOffice({ door });
/** From here to the wardrobe: it grows from the settings' button, and the focus comes back there. */
function toWardrobe(): void {
  setOffice({ door: null, wardrobe: true });
}
/** Signed in: on to one's person, to be made if there is none (or if it is the wardrobe's own address that led here). */
function entered(): void {
  if (isNewcomer() || new URLSearchParams(location.search).has("wardrobe")) return toWardrobe();
  go(null);
  showMe();
}

export function Door() {
  const dialog = useRef<HTMLDialogElement>(null),
    door = useOffice((s) => s.door),
    member = useOffice((s) => s.member);
  useInvite();
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (door && !d.open) d.showModal();
    else if (!door && d.open) d.close();
    // (a field to write in, or the window itself: a ringed button would shout)
    if (door) (d.querySelector<HTMLElement>("[data-focus]") ?? d).focus();
  }, [door]);
  // (pressed beside the window: shut; a press begun in a field and let go of outside is not one)
  const beside = (e: PointerEvent): void => {
    if (e.target === dialog.current) go(null);
  };
  return (
    <dialog
      className="door"
      id="door"
      tabIndex={-1}
      aria-labelledby="door-title"
      ref={dialog}
      onKeyDown={(e) => e.stopPropagation()}
      onPointerDown={beside}
      onClose={() => office().door && go(null)}
    >
      {door && (
        <div className="dr-body" data-page={door}>
          <IconButton name={tr("Закрыть")} d={ICONS.shut} className="dr-shut" onClick={() => go(null)} />
          {door === "invite" && <Three />}
          <h2 id="door-title">{door === "invite" && member ? tr("Вас ещё нет на карте") : TITLES[door]}</h2>
          {door === "invite" && <Invite signedIn={!!member} />}
          {(door === "login" || door === "register") && (
            <EnterForm how={door} onEntered={entered}>
              {door === "login" ? (
                <Turn text={tr("Нет аккаунта?")} to="register">
                  {tr("Создать аккаунт")}
                </Turn>
              ) : (
                <Turn text={tr("Уже есть аккаунт?")} to="login">
                  {tr("Войти")}
                </Turn>
              )}
            </EnterForm>
          )}
          {door === "me" && <Mine />}
        </div>
      )}
    </dialog>
  );
}

const Turn = ({ text, to, children }: { text: string; to: Page; children: ReactNode }) => (
  <p className="dr-turn">
    {text}{" "}
    <button type="button" className="dr-link" data-to={to} onClick={() => go(to)}>
      {children}
    </button>
  </p>
);

function Invite({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <p className="dr-text">{tr("Добавьте своего персонажа: оденьте его, и он будет ходить по офису вместе со всеми.")}</p>
      <button type="button" className="dr-main" onClick={() => (signedIn ? toWardrobe() : go("register"))}>
        {tr("Добавить персонажа")}
      </button>
      {!signedIn && (
        <button type="button" className="dr-quiet" onClick={() => go("login")}>
          {tr("У меня уже есть аккаунт")}
        </button>
      )}
    </>
  );
}

function Mine() {
  const member = useOffice((s) => s.member),
    mine = useOffice((s) => s.mine);
  if (!member) return null; // (signed out in another tab)
  return (
    <>
      <p className="dr-name">{fullName(member)}</p>
      <p className="dr-text">{mine ? STATE[mine] : tr("Персонажа пока нет.")}</p>
      <button type="button" className="dr-main" onClick={toWardrobe}>
        {isNewcomer() ? tr("Добавить персонажа") : tr("Мой персонаж")}
      </button>
      <button
        type="button"
        className="dr-quiet"
        id="door-leave"
        onClick={() => {
          leaveAccount();
          go(null);
        }}
      >
        {tr("Выйти из аккаунта")}
      </button>
    </>
  );
}
