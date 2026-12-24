// The API as a Vercel function. The pages themselves are plain files there, so only /api needs a server.
import type { IncomingMessage, ServerResponse } from 'node:http'
import { handleApi } from './api.ts'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (!(await handleApi(req, res))) res.writeHead(404).end()
  } catch {
    if (!res.headersSent) res.writeHead(500).end()
  }
}
