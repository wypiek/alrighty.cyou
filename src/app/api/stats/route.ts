import { requireUser, route, store } from "@/lib/server";

export const GET = route(async () => store().stats((await requireUser()).id));
