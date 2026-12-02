import { bearerOk } from "@/lib/auth";
import { lookupProjectSteps } from "@/lib/store";

/**
 * For /pipeline (scripts/project-steps.mjs): which steps to run for a project.
 * ?project=P-xxxxxxxx, or ?links=DES-123,FIG-… to find the project that owns them. Bearer INGEST_TOKEN.
 */
export async function GET(request: Request) {
  if (!bearerOk(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const project = url.searchParams.get("project") ?? undefined;
  const links = (url.searchParams.get("links") ?? "").split(",").map((l) => l.trim()).filter(Boolean);
  const found = await lookupProjectSteps(project, links);
  if (!found) return Response.json({ error: "No project has these links yet" }, { status: 404 });
  return Response.json(found);
}
