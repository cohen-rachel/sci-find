# Sci-find

A React frontend + python backend for exploring and comparing the academic output of your friends and colleagues. 
This uses the Semantic Scholar API to aggregate data about the listed scientist, and compare data accross researchers. 

<i>developed by cohen-rachel for fun :) <i>

## Feature highlights

- **Data collection dashboard** – Batch-ingest scientists via Semantic Scholar with year filters.
- **Group overview** – See graphs for publications, citations, and trends.
- **Individual profiles** – Select a scientist to inspect timelines, citations and more
- **Comparison (table) view** – Side-by-side table comparing scientists
- **Operations tab** – Export cached data, ping backend health, and review cache reset steps.

##API KEY
A key is not required to use the Semantic Scholar API, but it is heavily rate limited and may cause issues when using this app. You can request an API key here: https://www.semanticscholar.org/product/api#api-key

*Put the api key in a file called api_key.txt with nothing else in the file*

Previously, this also used an independent google scholar scraper called scholarly, which appears to be no longer in development. If scholarly gets fixed, then it can be turned on (the code exists already in this repo) and the data from both sources can be aggregated


## Setup

### 1. Run the backend (Python environment)

```bash
clone this repo and cd into it
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.app:app --reload --port 8000
```

Available endpoints:

- `GET /health`
- `GET /scientists`
- `GET /scientists/{name}`
- `GET /stats/overview`
- `POST /collect`

### 2. Run the front end (React)

```bash
cd frontend
npm install
npm run dev
```
navigate to your local host to see the frontend 

## Using the UI

1. Navigate to the **Data Collection** tab to add scientist names (one per line). Optional year filters accept:
   - Single year: `2021`
   - Range: `2019-2022` / `2019:2022`
   - List: `2020,2022,2024`
2. Pick which sources to use (Google Scholar scraper, Semantic Scholar API, or both).
3. Switch to **Group Overview**, **Profiles**, or **Comparison** to explore the cached data. Charts are the same Matplotlib images produced by the Python visualizer, encoded as base64.
4. Use **Settings** to export JSON/CSV snapshots, ping `/health`, or follow the cache-clearing instructions (`rm cache/*.json`).

## Project structure

```

├── /cache/             # Cached scientist JSON
├── backend/app.py               # FastAPI 
├── frontend/                    # React (Vite)
├── data_collector.py            # Publication collector
├── visualizations.py            # Stats + Matplotlib charts
├── requirements.txt             # Python deps
└── README.md                    # You are here
```


## TODO / next steps

- Add a DELETE endpoint to `backend/app.py` to clear cached scientists, then hook it up to the Settings page. 
- Make more in-depth visualizations with plotly 
- If a year is given, make the comparison only be for that year for all scientists
- Clear the cache or allow selecting specific scientists
- Theme toggle (light/dark)

