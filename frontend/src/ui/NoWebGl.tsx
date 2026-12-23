// The map cannot be drawn: no WebGL 2 in this browser, or the card was lost and did not come back. The panels work without
// it; this card says why there is no map. It does not leave by itself: the picture behind it does not come either.
import { useState } from "react";
import { useOffice } from "../view/store";
import { CornerCard } from "./shell/CornerCard";

const TITLE = "WebGL недоступен",
  AFTER_MS = 600;

export function NoWebGl() {
  const why = useOffice((s) => (s.boot === "on" ? null : s.nogl));
  // (lost again after it had come back: said again)
  return why && <Card key={why} why={why} />;
}
function Card({ why }: { why: "none" | "lost" }) {
  const [here, setHere] = useState(true),
    gone = (): void => setHere(false);
  if (!here) return null;
  return why === "none" ? (
    <CornerCard title={TITLE} ok="Понятно" after={AFTER_MS} onGone={gone}>
      <p className="hl-foot">
        В этом браузере не работает WebGL 2, поэтому карта не откроется. Обновите браузер или включите аппаратное ускорение.
      </p>
    </CornerCard>
  ) : (
    <CornerCard title={TITLE} ok="Обновить" onOk={() => location.reload()} after={AFTER_MS} onGone={gone}>
      <p className="hl-foot">Видеокарта перестала отвечать. Обновите страницу.</p>
    </CornerCard>
  );
}
