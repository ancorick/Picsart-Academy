import { tr } from "../../config/lang";
import type { ReactNode } from "react";
import { fullName } from "../../config/profile";
import { useOffice } from "../../view/store";
import { act } from "./dom";
import { begin, useDraft } from "./draft";
import { ICONS, IconButton } from "./Icon";

/** Under the robot: whose it is (the child), one's others by their names, and one more. */
export function Mine({ children, onChange, onMore }: { children: ReactNode; onChange(id: string): void; onMore(): void }) {
  const others = useDraft((s) => s.others),
    back = useDraft((s) => s.back),
    sent = useOffice((s) => s.mine !== null),
    kept = useDraft((s) => s.kept);
  return (
    <div className="wd-mine">
      {children}
      {/* (one more is being made: the way back to the one there) */}
      {back && (
        <button type="button" className="wd-quiet wd-other" onClick={() => act(() => begin(back, others))}>
          {fullName(back)}
        </button>
      )}
      {others.map((o) => (
        <button key={o.key} type="button" className="wd-quiet wd-other" onClick={() => onChange(o.id)}>
          {fullName(o.is)}
        </button>
      ))}
      {/* (one not sent to the service yet: the next Save sends them, and then there may be more) */}
      {kept && sent && <IconButton name={tr("Ещё один персонаж")} d={ICONS.plus} onClick={onMore} />}
    </div>
  );
}
