export interface PublicationBib {
  title?: string;
  pub_year?: number;
  venue?: string;
  abstract?: string | null;
  authors?: string[];
  semantic_url?: string;
}

export interface Publication {
  bib?: PublicationBib;
  num_citations?: number;
}

export interface ScientistRecord {
  name: string;
  affiliation?: string;
  publications?: Publication[];
  citation_count?: number;
  paper_count?: number;
  h_index?: number;
  i10_index?: number;
  collected_at?: string;
  source?: string;
}

export interface ScientistsResponse {
  count: number;
  scientists: ScientistRecord[];
}

export interface OverviewStats {
  total_people?: number;
  total_publications?: number;
  total_citations?: number;
  avg_publications_per_person?: number;
  avg_citations_per_paper?: number;
  median_citations_per_paper?: number;
  most_published_year?: {
    year: number;
    count: number;
  };
  oldest_paper?: number;
  newest_paper?: number;
}

export interface OverviewResponse {
  stats: OverviewStats;
  visualizations: {
    publications_over_time?: string | null;
    citation_distribution?: string | null;
  };
}

export interface IndividualStats {
  name: string;
  total_publications: number;
  total_citations: number;
  avg_citations_per_paper: number;
  h_index: number;
  i10_index: number;
  most_cited_paper?: {
    title?: string;
    citations?: number;
    year?: number;
  };
  publication_years?: number[];
  papers_per_year?: Record<string, number>;
  citations_per_year?: Record<string, number>;
  top_venues?: { venue: string; count: number }[];
  google_h_index?: number;
  google_i10_index?: number;
  affiliation?: string;
}

export interface ScientistDetailResponse {
  profile: ScientistRecord;
  stats: IndividualStats;
  visualizations: {
    timeline?: string | null;
    top_venues?: string | null;
  };
}

export interface CollectRequest {
  names: string[];
  years?: number[];
  // use_google: boolean;
  use_semantic: boolean;
}

export interface CollectResponse {
  count: number;
  results: ScientistRecord[];
}

export interface ComparisonRow {
  name: string;
  total_publications: number;
  total_citations: number;
  avg_citations_per_paper: number;
  h_index: number;
  i10_index: number;
}

