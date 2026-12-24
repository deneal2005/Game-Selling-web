import "server-only";
import { cache } from "react";
import { db, settings } from "./db";
import { DEFAULT_SETTINGS, type Settings } from "./site";

export const getSettings = cache(async (): Promise<Settings> => {
  const [row] = await db.select().from(settings);
  return { ...DEFAULT_SETTINGS, ...row?.data };
});
