// Every panel and button of the page. Their order is the old page's: it decides who lies over whom where the z-index is
// the same, and where Tab goes. The buttons stand before every panel: see Hud.tsx.
import { useEffect } from "react";
import { commands } from "../view/commands";
import { Door } from "./account/Door";
import { hudIn, watchBoot } from "./boot";
import { Editor } from "./editor/Editor";
import { Hello } from "./Hello";
import { Hud } from "./Hud";
import { Logs } from "./logs/Logs";
import { Minimap } from "./map/Minimap";
import { RoomCards } from "./map/RoomCards";
import { NoWebGl } from "./NoWebGl";
import { NowPanel } from "./now/NowPanel";
import { openAsked } from "./openAsked";
import { listenForPanels, providePanels } from "./panels";
import { Perf } from "./Perf";
import { Search } from "./search/Search";
import { Settings } from "./Settings";
import { TimeBox } from "./TimeBox";
import { Tip } from "./Tip";
import { ViewerDots } from "./viewers/ViewerDots";
import { ViewersPill } from "./viewers/ViewersPill";
import { Wardrobe } from "./wardrobe/Wardrobe";

function open(): void {
  commands.reveal();
  hudIn();
}

export function Shell() {
  useEffect(() => {
    const stops = [providePanels(), listenForPanels(), watchBoot(open), openAsked()];
    return () => stops.forEach((stop) => stop());
  }, []);
  return (
    <>
      <RoomCards />
      <Hud />
      <TimeBox />
      <Tip />
      <Editor />
      <Minimap />
      <Search />
      <Logs />
      <NowPanel />
      <ViewerDots />
      <ViewersPill />
      <Wardrobe />
      <Settings />
      <Door />
      <Perf />
      <Hello />
      <NoWebGl />
    </>
  );
}
