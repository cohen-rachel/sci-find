"""
Fetches publication data for scientists using Google Scholar API and/or Semantic Scholar API
"""
import json
import time
from datetime import datetime
from typing import List, Dict, Optional
from scholarly import scholarly
import pandas as pd
from semantic_api import *
from data_combiner import DataCombiner

class PublicationCollector:
    """
    Collects publication data for scientists from Google Scholar and/or Semantic Scholar
    
    Usage:
        # Use both sources 
        collector = PublicationCollector(use_google=True, use_semantic=True)
        
        # Google Scholar only
        collector = PublicationCollector(use_google=True, use_semantic=False)
        
        # Semantic Scholar only
        collector = PublicationCollector(use_google=False, use_semantic=True)
    """
    
    def __init__(self, cache_dir: str = "cache", use_google: bool = False, use_semantic: bool = True):
        self.cache_dir = cache_dir
        self.min_delay = 1  # seconds between API calls
        self.use_google = use_google
        self.use_semantic = use_semantic
        self.combiner = DataCombiner() if (use_google and use_semantic) else None
        
        if not use_google and not use_semantic:
            raise ValueError("At least one source (use_google or use_semantic) must be True")
    
    # ==================== Google Scholar Methods ====================
    
    def search_google_scholar_id(self, name: str) -> Optional[str]:
        """Search for a Google Scholar ID by name"""
        if not self.use_google:
            return None
            
        try:
            search_query = scholarly.search_author(name)
            author = next(search_query)
            return author.get('scholar_id', None)
        except Exception as e:
            print(f"Error searching Google Scholar for {name}: {e}")
            return None
    
    def get_google_author_profile(self, scholar_id: str) -> Dict:
        """Retrieve full author profile from Google Scholar"""
        if not self.use_google:
            return {}
            
        try:
            author = scholarly.search_author_id(scholar_id)
            scholarly.fill(author)
            return author
        except Exception as e:
            print(f"Error fetching Google Scholar profile for {scholar_id}: {e}")
            return {}
    
    def get_google_publications(self, scholar_id: str, years: Optional[List[int]] = None) -> Dict:
        """Get publications from Google Scholar only"""
        if not self.use_google:
            return {'name': 'Unknown', 'publications': [], 'source': 'google_scholar'}
        
        cached_file = f"{self.cache_dir}/google_{scholar_id}.json"
        
        # Try to load from cache
        try:
            with open(cached_file, 'r') as f:
                data = json.load(f)
                if not years:
                    return data
                data['publications'] = self._filter_by_year(data.get('publications', []), years)
                return data
        except FileNotFoundError:
            pass
        
        # Fetch from Google Scholar
        author_profile = self.get_google_author_profile(scholar_id)
        
        if not author_profile:
            return {'name': 'Unknown', 'publications': [], 'source': 'google_scholar'}
        
        # Extract publication data
        google_pubs = []
        for pub in author_profile.get('publications', []):
            try:
                scholarly.fill(pub)
                google_pubs.append(pub)
                time.sleep(self.min_delay)
            except Exception as e:
                print(f"Error filling publication: {e}")
                continue
        
        # Filter by year if specified
        if years:
            google_pubs = self._filter_by_year(google_pubs, years)
        
        # Prepare data structure
        google_data = {
            'name': author_profile.get('name', 'Unknown'),
            'scholar_id': scholar_id,
            'affiliation': author_profile.get('affiliation', ''),
            'publications': google_pubs,
            'h_index': author_profile.get('hindex', 0),
            'i10_index': author_profile.get('i10index', 0),
            'citation_count': author_profile.get('citedby', 0),
            'source': 'google_scholar',
            'collected_at': datetime.now().isoformat()
        }
        
        # Cache the results
        import os
        os.makedirs(self.cache_dir, exist_ok=True)
        with open(cached_file, 'w') as f:
            json.dump(google_data, f, indent=2)
        
        return google_data
    
    # ==================== Semantic Scholar Methods ====================
    
    def search_semantic_author_id(self, name: str) -> Optional[str]:
        """Search for a Semantic Scholar author ID by name"""
        if not self.use_semantic:
            return None
            
        try:
            authors = search_author_by_name(name)
            if authors:
                return authors[0].get('authorId', None)
            return None
        except Exception as e:
            print(f"Error searching Semantic Scholar for {name}: {e}")
            return None
    
    def get_semantic_publications(self, author_id: str, years: Optional[List[int]] = None) -> Dict:
        """Get publications from Semantic Scholar only"""
        if not self.use_semantic:
            return {'name': 'Unknown', 'publications': [], 'source': 'semantic_scholar'}
        
        cached_file = f"{self.cache_dir}/semantic_{author_id}.json"
        
        # Try to load from cache
        try:
            with open(cached_file, 'r') as f:
                data = json.load(f)
                if not years:
                    return data
                # Filter by year
                filtered_pubs = []
                for pub in data.get('publications', []):
                    pub_year = pub.get('bib', {}).get('pub_year')
                    if pub_year and int(pub_year) in years:
                        filtered_pubs.append(pub)
                data['publications'] = filtered_pubs
                return data
        except FileNotFoundError:
            pass
        
        # Get author info
        author_info = get_author_info(author_id)
        
        # Get papers
        semantic_papers = get_papers(author_id)

        # Convert to standard format
        publications = []
        for paper in semantic_papers:
            bib = {
                'title': paper.get('title', ''),
                'authors': [a.get('name', '') for a in paper.get('authors', [])],
                'pub_year': paper.get('year', ''),
                'venue': paper.get('venue', ''),
                'abstract': paper.get('abstract', ''),
                'semantic_id': paper.get('paperId', ''),
                'semantic_url': paper.get('url', ''),
                'fieldsOfStudy': paper.get('fieldsOfStudy', []),
                'semantic_citations': paper.get('citationCount', 0),
                'influential_citations': paper.get('influentialCitationCount', 0),
                'reference_count': paper.get('referenceCount', 0),
                'is_open_access': paper.get('isOpenAccess', False),
                'source': 'semantic_scholar'
            }
            publications.append({
                'bib': bib,
                'num_citations': paper.get('citationCount', 0)
            })
        
        semantic_data = {
            'name': author_info.get('name', 'Unknown'),
            'semantic_author_id': author_id,
            'affiliation': ', '.join(author_info.get('affiliations', [])) if author_info.get('affiliations') else '',
            'publications': publications,
            'h_index': author_info.get('hIndex', 0),
            'citation_count': author_info.get('citationCount', 0),
            'paper_count': author_info.get('paperCount', 0),
            'source': 'semantic_scholar',
            'collected_at': datetime.now().isoformat()
        }
        
        # Cache the results
        os.makedirs(self.cache_dir, exist_ok=True)
        with open(cached_file, 'w') as f:
            json.dump(semantic_data, f, indent=2)
        if years:
            semantic_data['publications'] = [d for d in semantic_data['publications'] if d.get('bib', {}).get('pub_year') and int(d['bib']['pub_year']) in years]
        return semantic_data
    
    # ==================== Combined Methods ====================
    
    def get_combined_publications(self, name: str, years: Optional[List[int]] = None) -> Dict:
        """
        Get publications from both sources and combine them
        
        Args:
            name: Scientist name
            years: Optional list of years to filter
            
        Returns:
            Combined data dictionary
        """
        google_data = None
        semantic_data = None
        
        # Get Google Scholar data
        if self.use_google:
            google_id = self.search_google_scholar_id(name)
            if google_id:
                google_data = self.get_google_publications(google_id, years)
                time.sleep(self.min_delay)
        
        # Get Semantic Scholar data
        if self.use_semantic:
            semantic_id = self.search_semantic_author_id(name)
            if semantic_id:
                semantic_data = self.get_semantic_publications(semantic_id, years)
                time.sleep(self.min_delay)
                # author_info = get_author_info(semantic_id)
                
            if not semantic_data:
                return {
                    'name': name,
                    'publications': [],
                    'error': 'Could not find data from Semantic Scholar',
                    'source': 'semantic_scholar'
                }
            # semantic_papers = []
            # for pub in semantic_data.get('publications', []):
            #     bib = pub.get('bib', {})
            #     #to save api requests, these are not needed now
            #     # tldr= get_paper_tldr(bib.get('semantic_id', ''))
            #     # bib['tldr'] = tldr.get('tldr', '')
            #     # bib['embedding'] = tldr.get('embedding', '')
            #     # bib['s2FieldsOfStudy'] = tldr.get('s2FieldsOfStudy', [])
                
            #     # references = get_paper_references(bib.get('semantic_id', ''))
            #     # if references:
            #     #     bib['references'] = references
            #     # else:
            #     #     bib['references'] = []
                
            #     # citations = get_paper_citations(bib.get('semantic_id', ''))
            #     # if citations:
            #     #     bib['citations'] = citations
            #     # else:
            #     #     bib['citations'] = []
            #     semantic_papers.append({
            #         'title': bib.get('title', ''),
            #         'paperId': bib.get('semantic_id', ''),
            #         'year': bib.get('pub_year'),
            #         'venue': bib.get('venue', ''),
            #         'abstract': bib.get('abstract', ''),
            #         'citationCount': bib.get('semantic_citations', 0),
            #         'influentialCitationCount': bib.get('influential_citations', 0),
            #         'referenceCount': bib.get('reference_count', 0),
            #         'isOpenAccess': bib.get('is_open_access', False),
            #         'fieldsOfStudy': bib.get('fieldsOfStudy', []),
            #         'authors': [{'name': a, 'authorId': ''} for a in bib.get('authors', [])],
            #         'url': bib.get('semantic_url', '')
            #     })
            # semantic_data['publications'] = semantic_papers
        # Combine if both sources available
        if google_data and semantic_data and self.combiner:
            # Convert semantic papers to list format

            
            # Combine the data
            formatted_google = {
                'name': google_data['name'],
                'publications': google_data['publications']
            }
            
            combined = self.combiner.combine_data(formatted_google, semantic_papers)
            
            # Merge metadata
            result = {
                'name': google_data.get('name') or semantic_data.get('name', 'Unknown'),
                'scholar_id': google_data.get('scholar_id', ''),
                'semantic_author_id': semantic_data.get('semantic_author_id', ''),
                'affiliation': google_data.get('affiliation') or semantic_data.get('affiliation', ''),
                'publications': combined['publications'],
                'h_index': max(google_data.get('h_index', 0), semantic_data.get('h_index', 0)),
                'i10_index': google_data.get('i10_index', 0),
                'citation_count': max(google_data.get('citation_count', 0), semantic_data.get('citation_count', 0)),
                'source': 'combined',
                'enrichment_stats': self.combiner.get_enrichment_stats(combined),
                'collected_at': datetime.now().isoformat()
            }
            
            return result
        
        # Return single source if only one available
        elif google_data:
            return google_data
        elif semantic_data:
            return semantic_data
        else:
            return {
                'name': name,
                'publications': [],
                'error': 'Could not find data from any source',
                'source': 'none'
            }
    
    # ==================== Helper Methods ====================
    
    def _filter_by_year(self, papers: List[Dict], years: List[int]) -> List[Dict]:
        """Filter papers by publication year(s)"""
        if not years or not papers:
            return papers
        
        filtered = []
        for paper in papers:
            pub_year = paper.get('bib', {}).get('pub_year', None)
            if pub_year and int(pub_year) in years:
                filtered.append(paper)
        return filtered
    
    # ==================== Public Interface Methods ====================
    
    def get_publications(self, identifier: str, years: Optional[List[int]] = None, source: str = 'auto') -> Dict:
        """
        Get publications - unified interface
        
        Args:
            identifier: Can be a name (for auto/combined), Google Scholar ID, or Semantic Scholar ID
            years: Optional list of years to filter
            source: 'auto' (use both), 'google' (Google Scholar ID), 'semantic' (Semantic Scholar ID), or 'combined' (name)
            
        Returns:
            Publication data dictionary
        """
        if source == 'auto' or source == 'combined':
            return self.get_combined_publications(identifier, years)
        elif source == 'google':
            return self.get_google_publications(identifier, years)
        elif source == 'semantic':
            return self.get_semantic_publications(identifier, years)
        else:
            raise ValueError(f"Unknown source: {source}. Use 'auto', 'google', 'semantic', or 'combined'")
    
    def batch_collect(self, names: List[str], years: Optional[List[int]] = None) -> List[Dict]:
        """Collect data for multiple scientists"""
        results = []
        
        for name in names:
            print(f"Processing {name}...")
            
            data = self.get_combined_publications(name, years)
            results.append(data)
            time.sleep(self.min_delay)
        
        return results
    
    def export_to_csv(self, data: List[Dict], filename: str = "AllRachel/publications_data.csv"):
        """Export collected data to CSV for easy analysis"""
        records = []
        
        for person in data:
            if 'publications' not in person:
                continue
                
            for pub in person['publications']:
                bib = pub.get('bib', {})
                records.append({
                    'name': person.get('name', 'Unknown'),
                    'scholar_id': person.get('scholar_id', ''),
                    'semantic_author_id': person.get('semantic_author_id', ''),
                    'publication_title': bib.get('title', ''),
                    'year': bib.get('pub_year', ''),
                    'venue': bib.get('venue', ''),
                    'authors': ', '.join(bib.get('author', [])) if isinstance(bib.get('author'), list) else bib.get('author', ''),
                    'citations': pub.get('num_citations', 0),
                    'pub_url': pub.get('pub_url', ''),
                    'abstract': bib.get('abstract', ''),
                    'semantic_id': bib.get('semantic_id', ''),
                    'fields_of_study': ', '.join(bib.get('fieldsOfStudy', [])) if isinstance(bib.get('fieldsOfStudy'), list) else '',
                    'source': bib.get('source', person.get('source', 'unknown'))
                })
        
        df = pd.DataFrame(records)
        df.to_csv(filename, index=False)
        return df
