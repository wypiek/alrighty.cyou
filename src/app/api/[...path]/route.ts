import { handle } from "@/server/api";

type P = { params: Promise<{ path: string[] }> };
const run = async (req: Request, { params }: P) => handle(req, (await params).path);
export { run as GET, run as POST, run as PUT, run as PATCH, run as DELETE };
