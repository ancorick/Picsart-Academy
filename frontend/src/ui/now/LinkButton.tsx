// The chain by a lesson: a link to its room, copied, or given to the system's Share on a phone.
import { tr } from "../../config/lang";
import { useEffect, useState, type MouseEvent } from "react";
import { linkTo } from "../../view/address";
import { canShare, shareOrCopy } from "../share";

type Said = "" | "done" | "fail";
const SAID_MS = 1600;
const TITLES: Readonly<Record<Exclude<Said, "">, string>> = {
  done: tr("Ссылка скопирована"),
  fail: tr("Не вышло скопировать: ссылка в адресной строке"),
};

export function LinkButton({ name }: { name: string }) {
  const [said, setSaid] = useState<Said>("");
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(""), SAID_MS);
    return () => clearTimeout(timer);
  }, [said]);

  const press = async (e: MouseEvent): Promise<void> => {
    e.stopPropagation();
    const how = await shareOrCopy(linkTo({ kind: "room", name }).href, `${name} · Picsart Academy`);
    if (how === "copied") setSaid("done");
    else if (how === "failed") setSaid("fail");
  };
  const what = canShare() ? tr("Поделиться ссылкой") : tr("Скопировать ссылку");
  return (
    <button
      type="button"
      className={said ? `nw-link ${said}` : "nw-link"}
      title={said ? TITLES[said] : what}
      aria-label={`${what}: ${name}`}
      onClick={(e) => void press(e)}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.6 2.6 0 0 1 3.7 3.7L10.7 8.2M9 11.5l-1.2 1.2a2.6 2.6 0 0 1-3.7-3.7l1.2-1.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
