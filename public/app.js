const jobsList = document.getElementById("jobs");
const savedJobsList = document.getElementById("saved-jobs");
const savedEmpty = document.getElementById("saved-empty");
const search = document.getElementById("search");
const message = document.getElementById("message");

async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function jobDescription(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

function makeJobItem(job, buttonLabel, onClick, disabled = false) {
  const item = document.createElement("li");
  const copy = document.createElement("span");
  copy.className = "job-copy";
  copy.textContent = jobDescription(job);

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = buttonLabel;
  button.disabled = disabled;
  button.addEventListener("click", onClick);

  item.append(copy, button);
  return item;
}

async function loadSavedJobs() {
  const { savedJobs } = await requestJson("/api/saved");
  savedJobsList.replaceChildren();
  savedEmpty.hidden = savedJobs.length > 0;

  for (const job of savedJobs) {
    savedJobsList.append(makeJobItem(job, "Remove", async () => {
      try {
        await requestJson(`/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
        message.textContent = "Job removed from saved jobs.";
        await refresh();
      } catch (error) {
        message.textContent = error.message;
      }
    }));
  }
}

async function loadJobs(query = "") {
  const jobs = await requestJson(`/api/jobs?q=${encodeURIComponent(query)}`);
  const { savedJobs } = await requestJson("/api/saved");
  const savedIds = new Set(savedJobs.map((job) => job.id));
  jobsList.replaceChildren();

  for (const job of jobs) {
    const isSaved = savedIds.has(job.id);
    jobsList.append(makeJobItem(job, isSaved ? "Saved" : "Save", async () => {
      try {
        await requestJson("/api/saved", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jobId: job.id }),
        });
        message.textContent = "Job saved successfully.";
        await refresh();
      } catch (error) {
        message.textContent = error.message;
      }
    }, isSaved));
  }
}

async function refresh() {
  await Promise.all([loadJobs(search.value), loadSavedJobs()]);
}

search.addEventListener("input", () => {
  loadJobs(search.value).catch((error) => { message.textContent = error.message; });
});

refresh().catch((error) => { message.textContent = error.message; });
