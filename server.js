// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) {
      const error = new Error("Request body is too large");
      error.status = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(raw || "{}");
  } catch {
    const error = new Error("Request body must be valid JSON");
    error.status = 400;
    throw error;
  }
}

export function createApp() {
  // In-memory storage is intentional: the work sample does not need a database.
  // Each app instance gets its own saved-jobs collection (also useful for tests).
  const savedJobIds = new Set();

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && url.pathname === "/api/saved") {
        const jobs = await loadJobs();
        const savedJobs = [...savedJobIds]
          .map((id) => findJob(jobs, id))
          .filter(Boolean);
        return sendJson(res, 200, { savedJobs });
      }

      if (req.method === "POST" && url.pathname === "/api/saved") {
        const body = await readJsonBody(req);
        if (typeof body.jobId !== "string" || !body.jobId.trim()) {
          return sendJson(res, 400, { error: "jobId is required" });
        }

        const jobs = await loadJobs();
        const job = findJob(jobs, body.jobId.trim());
        if (!job) return sendJson(res, 404, { error: "Job not found" });

        if (savedJobIds.has(job.id)) {
          return sendJson(res, 200, { job, alreadySaved: true });
        }

        savedJobIds.add(job.id);
        return sendJson(res, 201, { job, alreadySaved: false });
      }

      const deleteMatch = url.pathname.match(/^\/api\/saved\/([^/]+)$/);
      if (req.method === "DELETE" && deleteMatch) {
        const jobId = decodeURIComponent(deleteMatch[1]);
        if (!savedJobIds.has(jobId)) {
          return sendJson(res, 404, { error: "Saved job not found" });
        }
        savedJobIds.delete(jobId);
        return sendJson(res, 200, { deleted: true, jobId });
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }

      return sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      if (err.status) return sendJson(res, err.status, { error: err.message });
      console.error(err);
      return sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
