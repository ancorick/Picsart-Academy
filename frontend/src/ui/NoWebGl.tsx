// There is no map: no WebGL 2 in this browser, or the card was lost and did not come back, or the map's code fell or did
// not come (WebGL has no part in that: said apart). The panels work without it; this card says why. It does not leave by
// itself: the picture behind it does not come either.
import { tr } from "../config/lang";
import { useState } from "react";
import { useOffice } from "../view/store";
import { CornerCard } from "./shell/CornerCard";

const TITLE = tr("WebGL недоступен"),
  FELL = tr("Карта не загрузилась"),
  AFTER_MS = 600;

export function NoWebGl() {
  const why = useOffice((s) => (s.boot === "on" ? null : s.nogl));
  // (lost again after it had come back: said again)
  return why && <Card key={why} why={why} />;
}
function Card({ why }: { why: "none" | "lost" | "fell" }) {
  const [here, setHere] = useState(true),
    gone = (): void => setHere(false);
  if (!here) return null;
  return why === "none" ? (
    <CornerCard title={TITLE} ok={tr("Понятно")} after={AFTER_MS} onGone={gone}>
      <p className="hl-foot">
        {tr("В этом браузере не работает WebGL 2, поэтому карта не откроется. Обновите браузер или включите аппаратное ускорение.")}
      </p>
    </CornerCard>
  ) : (
    <CornerCard title={why === "fell" ? FELL : TITLE} ok={tr("Обновить")} onOk={() => location.reload()} after={AFTER_MS} onGone={gone}>
      <p className="hl-foot">{why === "fell" ? tr("При загрузке карты произошла ошибка. Обновите страницу.") : tr("Видеокарта перестала отвечать. Обновите страницу.")}</p>
    </CornerCard>
  );
}
