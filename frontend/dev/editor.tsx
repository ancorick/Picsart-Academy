// The whole page with the editor's insides at hand (window.__editor): for tools that press and look.
import "../src/app/main";
import { cam, camera } from "../src/scene/camera/mapCamera";
import { overlay } from "../src/scene/picture/overlay";
import { storeyGroups } from "../src/scene/place";
import { editor, live, useEditor } from "../src/view/editor";
import { project } from "../src/view/screen";
import { sessionNow } from "../src/view/session";
import { office, setOffice } from "../src/view/store";

Object.assign(window, { __editor: { cam, camera, overlay, storeyGroups, editor, live, useEditor, project, sessionNow, office, setOffice } });
