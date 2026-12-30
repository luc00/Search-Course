import type { IncomingMessage, ServerResponse } from "http";
import {
  ensurePostMethod,
  handleCourseCurriculum,
  parseRequestBody,
  sendJson,
} from "./_lib/courseApi.js";

export default async function handler(
  req: IncomingMessage & { method?: string; body?: unknown },
  res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }
) {
  if (!ensurePostMethod(req, res)) return;
  const body = await parseRequestBody(req);
  const result = await handleCourseCurriculum(body);
  sendJson(res, result.status, result.json);
}
