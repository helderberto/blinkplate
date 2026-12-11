import { readFile } from 'node:fs/promises';

import { z } from 'zod';

import { SetupError } from '@/shared/errors';
import { NAME } from '@/shared/name';

export const DEFAULT_VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

export const DEFAULT_TRAILER = 'Blinkplate-Approved';

const viewportSchema = z.strictObject({
  name: z.string().regex(NAME),
  width: z.int().positive(),
  height: z.int().positive(),
});

const pageSchema = z.strictObject({
  name: z.string().regex(NAME),
  path: z.string().startsWith('/'),
  mask: z.array(z.string()).default([]),
  waitFor: z.string().optional(),
  auth: z.boolean().default(true),
});

const authSchema = z.strictObject({
  script: z.string().min(1),
});

const approveSchema = z.strictObject({
  maxDiffRatio: z.number().min(0).max(1).default(0),
  pages: z.array(z.string()).default([]),
  trailer: z
    .string()
    .regex(/^[\w-]+$/)
    .default(DEFAULT_TRAILER),
});

const unique = (names: readonly string[]) => new Set(names).size === names.length;

const configSchema = z.strictObject({
  $schema: z.string().optional(),
  setup: z.string().optional(),
  build: z.string().optional(),
  start: z.string().min(1),
  url: z.url(),
  startTimeout: z.int().positive().default(120_000),
  pages: z
    .array(pageSchema)
    .min(1)
    .refine((pages) => unique(pages.map((page) => page.name)), 'page names must be unique'),
  viewports: z
    .array(viewportSchema)
    .min(1)
    .refine(
      (list) => unique(list.map((viewport) => viewport.name)),
      'viewport names must be unique',
    )
    .default(DEFAULT_VIEWPORTS.map((viewport) => ({ ...viewport }))),
  ignoreConsole: z.array(z.string()).default([]),
  fixedTime: z.iso.datetime({ offset: true }).optional(),
  auth: authSchema.optional(),
  approve: approveSchema.prefault({}),
});

export type Config = z.infer<typeof configSchema>;

export const parseConfig = (raw: unknown): Config => {
  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SetupError(`Invalid config:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
};

const readJson = async (file: string): Promise<unknown> => {
  const text = await readFile(file, 'utf8').catch(() => {
    throw new SetupError(`Config not found: ${file}`);
  });
  try {
    return JSON.parse(text);
  } catch {
    throw new SetupError(`Config is not valid JSON: ${file}`);
  }
};

export const loadConfig = async (file: string): Promise<Config> =>
  parseConfig(await readJson(file));
