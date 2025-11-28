"""FastAPI backend for Sci-find.

Provides collection endpoints plus cached analytics for the React client.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.encoders import jsonable_encoder
import numpy as np
from pydantic import BaseModel, Field

# Ensure local modules can be imported regardless of the working directory
ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.append(str(ROOT_DIR))

from data_collector import PublicationCollector  # noqa: E402
from visualizations import PublicationStatistics, PublicationVisualizer  # noqa: E402


CACHE_DIR = ROOT_DIR / "cache"


def _load_cached_data() -> List[Dict[str, Any]]:
    """Load cached scientist JSON files from disk."""
    if not CACHE_DIR.exists():
        return []

    data: List[Dict[str, Any]] = []
    for file_path in CACHE_DIR.glob("*.json"):
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data.append(json.load(f))
        except json.JSONDecodeError:
            continue
    return data


class CollectRequest(BaseModel):
    names: List[str] = Field(..., example=["Ada Lovelace", "Albert Einstein"])
    years: Optional[List[int]] = Field(
        default=None,
        description="Subset of publication years to collect. Empty means all years.",
        example=[2018, 2019, 2020],
    )
    use_google: bool = Field(default=False, description="Enable Google Scholar scraping.")
    use_semantic: bool = Field(default=True, description="Enable Semantic Scholar API.")


class CollectResponse(BaseModel):
    count: int
    results: List[Dict[str, Any]]


CUSTOM_ENCODERS = {
    np.integer: int,
    np.floating: float,
}


def to_jsonable(payload: Any) -> Any:
    return jsonable_encoder(payload, custom_encoder=CUSTOM_ENCODERS)


app = FastAPI(title="Sci-find API", version="0.1.0", root_path="/api")


@app.get("/health")
def health() -> Dict[str, str]:
    """Lightweight health check endpoint."""
    return {"status": "ok"}


@app.get("/scientists")
def list_scientists() -> Dict[str, Any]:
    """Return all cached scientist records."""
    data = _load_cached_data()
    return to_jsonable({"count": len(data), "scientists": data})


@app.get("/scientists/{name}")
def get_scientist(name: str) -> Dict[str, Any]:
    """Return details and stats for a single scientist."""
    data = _load_cached_data()
    person = next((d for d in data if d.get("name", "").lower() == name.lower()), None)
    if not person:
        raise HTTPException(status_code=404, detail=f"No cached data for {name}")

    stats = PublicationStatistics(data)
    individual_stats = stats.individual_stats(person.get("name", name))

    viz = PublicationVisualizer(stats)
    timeline_img = viz.plot_individual_timeline(person.get("name", name))
    venues_img = viz.plot_top_venues(person.get("name", name))

    return to_jsonable({
        "profile": person,
        "stats": individual_stats,
        "visualizations": {
            "timeline": timeline_img,
            "top_venues": venues_img,
        },
    })


@app.get("/stats/overview")
def get_overview() -> Dict[str, Any]:
    """Return aggregate stats plus base64-encoded charts."""
    data = _load_cached_data()
    if not data:
        raise HTTPException(status_code=404, detail="No cached data available")

    stats = PublicationStatistics(data)
    overview = stats.overall_stats()

    viz = PublicationVisualizer(stats)
    publications_img = viz.plot_publications_over_time()
    citations_img = viz.plot_citations_distribution()

    return to_jsonable({
        "stats": overview,
        "visualizations": {
            "publications_over_time": publications_img,
            "citation_distribution": citations_img,
        },
    })


@app.post("/collect", response_model=CollectResponse)
def collect_data(request: CollectRequest) -> CollectResponse:
    """Trigger publication data collection for a list of scientists."""
    if not request.names:
        raise HTTPException(status_code=400, detail="At least one name is required.")
    if not request.use_google and not request.use_semantic:
        raise HTTPException(status_code=400, detail="Enable at least one data source.")

    collector = PublicationCollector(
        use_google=request.use_google,
        use_semantic=request.use_semantic,
    )

    results = collector.batch_collect(request.names, request.years)
    return CollectResponse(count=len(results), results=results)


