import { tr } from "../../config/lang";
import { useEffect, useState } from "react";
import type { Me, Meta } from "../../events/api/types";
import { AccountsTab } from "./accounts/AccountsTab";
import { AttendanceTab } from "./attendance/AttendanceTab";
import { CharactersTab } from "./characters/CharactersTab";
import { CoursesTab } from "./courses/CoursesTab";
import { PeopleTab } from "./people/PeopleTab";
import { SayCard } from "./say/SayCard";
import { TeachersTab } from "./teachers/TeachersTab";

type Tab = "people" | "teachers" | "characters" | "courses" | "attendance" | "accounts";
const TABS: readonly { readonly name: Tab; readonly text: string; readonly admin: boolean }[] = [
  { name: "people", text: tr("Люди"), admin: true },
  { name: "teachers", text: tr("Учителя"), admin: true },
  { name: "characters", text: tr("Персонажи"), admin: true },
  { name: "courses", text: tr("Курсы"), admin: false },
  { name: "attendance", text: tr("Посещаемость"), admin: false },
  { name: "accounts", text: tr("Аккаунты"), admin: true },
];

/** The tabs are all in the page, hidden but one: filters, an open form, a group's list outlive a change of tab. Each
 *  opening (a press on the chosen one too) is a visit, and a visit reads anew. */
export function Panel({ me, meta }: { me: Me; meta: Meta }) {
  const admin = me.account.role === "admin",
    first: Tab = admin ? "people" : "attendance";
  const [tab, setTab] = useState<Tab>(first),
    [visits, setVisits] = useState<Readonly<Record<Tab, number>>>({
      people: 0,
      teachers: 0,
      characters: 0,
      courses: 0,
      attendance: 0,
      accounts: 0,
      [first]: 1,
    }),
    [pending, setPending] = useState(0);
  // (each tab has its own colour; it stays after the way out)
  useEffect(() => {
    document.body.dataset.tab = tab;
  }, [tab]);
  function open(name: Tab): void {
    setTab(name);
    setVisits(v => ({ ...v, [name]: v[name] + 1 }));
  }

  const bodies: Record<Tab, React.ReactNode> = {
    people: <PeopleTab visit={visits.people} meta={meta} />,
    teachers: <TeachersTab visit={visits.teachers} />,
    characters: <CharactersTab visit={visits.characters} onPending={setPending} />,
    courses: <CoursesTab visit={visits.courses} />,
    attendance: <AttendanceTab visit={visits.attendance} />,
    accounts: <AccountsTab visit={visits.accounts} meta={meta} meId={me.account.id} />,
  };
  const mine = TABS.filter(t => admin || !t.admin);
  return (
    <section id="panel">
      {admin && <SayCard admin={admin} meta={meta} />}
      <nav className="tabs" role="tablist">
        {mine.map(t => (
          <button
            key={t.name}
            type="button"
            role="tab"
            data-tab={t.name}
            aria-selected={t.name === tab}
            onClick={() => open(t.name)}
          >
            {t.text}
            {t.name === "characters" && pending > 0 && (
              <span className="count" title={tr("Ждут решения")}>
                {pending}
              </span>
            )}
          </button>
        ))}
      </nav>
      {mine.map(t => (
        <section key={t.name} className="tab" data-tab={t.name} hidden={t.name !== tab}>
          {bodies[t.name]}
        </section>
      ))}
    </section>
  );
}
