# Saved Jobs – Job Board

A small full-stack job board application built as part of the insiderOne Software Development Intern work sample.

The application allows users to save jobs they are interested in, view their saved jobs, and remove saved jobs without refreshing the page.

## Features

- Displays a list of available jobs.
- Searches jobs by title, company, or location.
- Provides a Save button for each job.
- Displays saved jobs in a separate section.
- Allows users to remove saved jobs.
- Updates the interface without a full page reload.
- Prevents duplicate saved jobs.
- Handles invalid and unknown job IDs with appropriate HTTP error responses.
- Uses an in-memory data structure; no database or additional packages are required.

## Technology Stack

- Node.js
- JavaScript
- HTML and CSS
- HTTP JSON APIs
- Node.js built-in test runner

## Project Structure

```text
job-board-starter/
├── server.js
├── jobs.json
├── package.json
├── lib/
│   └── jobs.js
├── public/
│   ├── index.html
│   └── app.js
└── test/
    ├── jobs.test.js
    └── saved-jobs.test.js
```

## Getting Started

### Requirements

- Node.js 20 or newer
- npm

No additional package installation is required.

### Run the application

```bash
npm start
```

Open the application at:

http://localhost:3000

### Run tests

```bash
npm test
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/saved` | Returns all saved jobs |
| POST | `/api/saved` | Saves a job using its job ID |
| DELETE | `/api/saved/:jobId` | Removes a saved job |

### Save a job

Request:

```http
POST /api/saved
Content-Type: application/json
```

```json
{
  "jobId": "JOB_ID"
}
```

The server validates the job ID and prevents duplicate saves.

### Get saved jobs

```http
GET /api/saved
```

Returns the saved job records.

### Remove a saved job

```http
DELETE /api/saved/JOB_ID
```

Removes the specified job from the saved collection.

## Validation and Error Handling

- Missing job IDs return HTTP 400.
- Unknown job IDs return HTTP 404.
- Malformed JSON requests return HTTP 400.
- Saving an already-saved job does not create a duplicate.
- Removing a job that is not currently saved returns HTTP 404.
- Invalid requests are handled without crashing the server.

## Implementation Decisions

Saved job IDs are stored in an in-memory JavaScript `Set`.

A `Set` was chosen because it stores unique values and supports efficient membership checks. Before saving a job, the server verifies that the job exists in the existing jobs data.

The API returns job details from the existing jobs data so the frontend can display the same information in both the main job list and the Saved Jobs section.

Since the task does not require a database, no external database or additional npm dependency was introduced.

**Limitation:** Saved jobs are stored in server memory and are cleared when the server restarts.

## Testing

The original starter tests have been retained.

Additional tests cover:

- Retrieving an initially empty saved-jobs list.
- Saving a valid job.
- Preventing duplicate saves.
- Rejecting missing and unknown job IDs.
- Removing a saved job.
- Handling deletion of an unknown saved job.
- Handling malformed JSON without crashing the server.

The test suite was run locally with `npm test` and all 9 tests passed.

## Possible Future Improvements

- Persistent storage for saved jobs.
- Browser-based interaction and accessibility tests.
- More detailed validation and user feedback.
- Improved accessibility for keyboard and screen-reader users.

## AI and Tool Use Disclosure

AI assistance was used during development to help understand the requirements, implement parts of the saved-jobs functionality, review the implementation, and prepare tests and documentation.

The project was run locally, and the test suite was executed by the candidate. The candidate should review and understand the implementation and verify the functionality before submission.
