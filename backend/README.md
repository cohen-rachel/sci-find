# Sci-find FastAPI backend

This backend exposes the existing `PublicationCollector` and visualization
utilities through a FastAPI service so that a React client (or any HTTP client)
can interact with them.

## Installation

```bash
cd /Users/rachelcohen/Documents/Semantic-Scholar/AllRachel
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Running locally

```bash
uvicorn backend.app:app --reload --port 8000
```

The service exposes:

- `GET /health` – health check
- `GET /scientists` – list cached scientist records
- `GET /scientists/{name}` – stats + charts for a scientist
- `GET /stats/overview` – aggregate stats + charts
- `POST /collect` – collect data for a list of scientists

Use any HTTP client (curl, Thunder Client, Postman) to verify responses before
connecting the upcoming React UI.


