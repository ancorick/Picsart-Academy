// What comes in with a request, read with care: nothing in it is trusted to be of the right type.
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { isTwice } from "../db.ts";
import { isDayKey } from "../schedule.ts";

/** A mistake of the asker's: its text and status are the answer. */
export class Bad extends Error {
  readonly status: number;
  constructor(msg: string, status = 400) {
    super(msg);
    this.status = status;
  }
}

export type Body = Record<string, unknown>;
export const bodyOf = (req: Request): Body => req.body || {};
export const listOf = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null);
/** Anything as text; "" for an object that cannot be one ({"toString": 1}). */
export const textOf = (v: unknown): string => {
  if (v == null) return "";
  try {
    return String(v);
  } catch {
    return "";
  }
};

/** Text with its spaces put in order. */
export const clean = (s: unknown): string => (s ? textOf(s).split(/\s+/).filter(Boolean).join(" ") : "");
export const str = (v: unknown, max = 200): string => textOf(v).trim().slice(0, max);
export const int = (v: unknown, lo: number, hi: number): number | null => {
  if (v === null || v === "" || v === undefined) return null;
  const n = Number(typeof v === "object" ? textOf(v) || NaN : v);
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Bad(`число от ${lo} до ${hi}`);
  return n;
};

/** A part of the address (`:id`); the route has it, or it would not have been taken. */
export const param = (req: Request, name: string): string => req.params[name] ?? "";
export const dayKey = (v: unknown, error = "date must look like 2026-12-01"): string => {
  if (!isDayKey(v)) throw new Bad(error);
  return String(v);
};
export const stamp = (): string => new Date().toISOString();

/** A step before a handler; its own failure is told by the app's last one (app.ts). */
export const step =
  (f: (req: Request, res: Response, next: NextFunction) => Promise<void>): RequestHandler =>
  (req, res, next) =>
    void f(req, res, next).catch(next);
/** A handler whose mistakes become answers. */
export const run =
  (f: (req: Request, res: Response) => unknown): RequestHandler =>
  async (req, res) => {
    try {
      await f(req, res);
    } catch (e) {
      if (e instanceof Bad) {
        res.status(e.status).json({ error: e.message });
        return;
      }
      if (isTwice(e)) {
        res.status(409).json({ error: "Такая запись уже есть" });
        return;
      }
      console.error(e);
      res.status(500).json({ error: "Ошибка сервера" });
    }
  };
