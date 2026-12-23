import { tr } from "../../config/lang";
import type { CSSProperties } from "react";
import type { MapLesson } from "../../sim/lessonsNow";
import { LinkButton } from "./LinkButton";
import { groupText, passed, teacherOf, whenText } from "./rowText";

interface LessonRowProps {
  lesson: MapLesson;
  /** on now; else it is one of those to come */
  live: boolean;
  minutes: number;
  onRoom(lesson: MapLesson): void;
  onTeacher(name: string, lesson: MapLesson): void;
}
export function LessonRow({ lesson, live, minutes, onRoom, onTeacher }: LessonRowProps) {
  const teacher = teacherOf(lesson),
    done: CSSProperties & { "--done": string } = { "--done": `${passed(lesson, minutes)}%` };
  return (
    <li className={live ? "nw-row on" : "nw-row"} style={live ? done : undefined}>
      <button type="button" className="nw-main" title={tr("Показать {0}", lesson.room)} onClick={() => onRoom(lesson)}>
        <span className="nw-room">
          {lesson.room}
          <small className="nw-fl">{tr("{0} эт.", lesson.floor)}</small>
        </span>
        <time className={live ? "nw-when live" : "nw-when"}>{whenText(lesson, live, minutes)}</time>
      </button>
      <div className="nw-sub">
        {teacher && (
          <button type="button" className="nw-who" title={tr("Найти: {0}", teacher)} onClick={() => onTeacher(teacher, lesson)}>
            {teacher}
          </button>
        )}
        <span>{groupText(lesson, live)}</span>
      </div>
      <LinkButton name={lesson.room} />
    </li>
  );
}
