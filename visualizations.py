
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.style as style
import seaborn as sns
from typing import List, Dict, Optional
import pandas as pd
import io
import base64
from typing import List, Dict
import pandas as pd
from collections import Counter
import numpy as np


class PublicationStatistics:
    
    def __init__(self, data: List[Dict]):
        self.data = data
        self.df = self._create_dataframe()
    
    def _create_dataframe(self) -> pd.DataFrame:
        records = []
        
        for person in self.data:
            if 'publications' not in person:
                continue
                
            for pub in person['publications']:
                bib = pub.get('bib', {})
                records.append({
                    'name': person.get('name', 'Unknown'),
                    'scholar_id': person.get('scholar_id', ''),
                    'title': bib.get('title', ''),
                    'year': bib.get('pub_year', None),
                    'venue': bib.get('venue', ''),
                    'authors': ', '.join(bib.get('author', [])) if isinstance(bib.get('author'), list) else bib.get('author', ''),
                    'citations': pub.get('num_citations', 0),
                    'abstract': bib.get('abstract', '')
                })
        
        return pd.DataFrame(records)
    
    def overall_stats(self) -> Dict:
        if self.df.empty:
            return {}
        
        stats = {
            'total_people': self.df['name'].nunique(),
            'total_publications': len(self.df),
            'total_citations': self.df['citations'].sum(),
            'avg_publications_per_person': self.df.groupby('name').size().mean(),
            'avg_citations_per_paper': self.df['citations'].mean(),
            'median_citations_per_paper': self.df['citations'].median(),
            'most_published_year': self._get_most_published_year(),
            'oldest_paper': int(self.df['year'].min()) if pd.notna(self.df['year'].min()) else None,
            'newest_paper': int(self.df['year'].max()) if pd.notna(self.df['year'].max()) else None
        }
        
        return stats
    
    def individual_stats(self, name: str) -> Dict:
        """Calculate statistics for a specific individual"""
        person_df = self.df[self.df['name'] == name]
        
        if person_df.empty:
            return {}
        
        # Get h-index and other metrics from original data
        person_data = next((p for p in self.data if p.get('name') == name), {})
        
        stats = {
            'name': name,
            'total_publications': len(person_df),
            'total_citations': person_df['citations'].sum(),
            'avg_citations_per_paper': person_df['citations'].mean(),
            'h_index': self._calculate_h_index(person_df['citations']),
            'i10_index': len(person_df[person_df['citations'] >= 10]),
            'most_cited_paper': self._get_most_cited(person_df),
            'publication_years': sorted(person_df['year'].dropna().unique().tolist()),
            'papers_per_year': person_df.groupby('year').size().to_dict(),
            'citations_per_year': person_df.groupby('year')['citations'].sum().to_dict(),
            'top_venues': self._get_top_venues(person_df, top_n=5)
        }
        
        # Add data from original source if available
        if person_data:
            stats['google_h_index'] = person_data.get('h_index', 0)
            stats['google_i10_index'] = person_data.get('i10_index', 0)
            stats['affiliation'] = person_data.get('affiliation', '')
        
        return stats
    
    def _calculate_h_index(self, citations: pd.Series) -> int:
        if len(citations) == 0:
            return 0
        
        sorted_citations = sorted(citations, reverse=True)
        h_index = 0
        
        for i, cit in enumerate(sorted_citations, start=1):
            if cit >= i:
                h_index = i
            else:
                break
        
        return h_index
    
    def _get_most_cited(self, df: pd.DataFrame) -> Dict:
        if df.empty:
            return {}
        
        most_cited = df.loc[df['citations'].idxmax()]
        return {
            'title': most_cited['title'],
            'citations': int(most_cited['citations']),
            'year': int(most_cited['year']) if pd.notna(most_cited['year']) else None
        }
    
    def _get_top_venues(self, df: pd.DataFrame, top_n: int = 5) -> List[Dict]:
        venues = df['venue'].dropna()
        if venues.empty:
            return []
        
        venue_counts = Counter(venues)
        top_venues = venue_counts.most_common(top_n)
        
        return [{'venue': venue, 'count': count} for venue, count in top_venues]
    
    def _get_most_published_year(self) -> Dict:
        years = self.df['year'].dropna()
        if years.empty:
            return {}
        
        year_counts = Counter(years)
        most_common_year, count = year_counts.most_common(1)[0]
        
        return {'year': int(most_common_year), 'count': count}
    
    def comparison_stats(self) -> pd.DataFrame:
        comparison = []
        
        for name in self.df['name'].unique():
            stats = self.individual_stats(name)
            comparison.append({
                'name': stats['name'],
                'total_publications': stats['total_publications'],
                'total_citations': stats['total_citations'],
                'avg_citations_per_paper': round(stats['avg_citations_per_paper'], 2),
                'h_index': stats['h_index'],
                'i10_index': stats['i10_index']
            })
        
        return pd.DataFrame(comparison).sort_values('total_citations', ascending=False)
    
    def yearly_trends(self) -> Dict:
        if self.df.empty or self.df['year'].isna().all():
            return {}
        
        yearly_data = self.df.groupby('year').agg({
            'name': 'count',
            'citations': 'sum'
        }).rename(columns={'name': 'num_publications', 'citations': 'total_citations'})
        
        return {
            'years': yearly_data.index.tolist(),
            'publications': yearly_data['num_publications'].tolist(),
            'citations': yearly_data['total_citations'].tolist()
        }
    
    def co_author_analysis(self, name: str) -> List[Dict]:
        """Analyze co-authors for a specific person"""
        person_df = self.df[self.df['name'] == name]
        
        if person_df.empty:
            return []
        
        co_authors = []
        for authors_str in person_df['authors'].dropna():
            if isinstance(authors_str, str):
                authors_list = [a.strip() for a in authors_str.split(',')]
                for author in authors_list:
                    if author.lower() != name.lower():  # Exclude self
                        co_authors.append(author)
        
        co_author_counts = Counter(co_authors)
        return [{'name': name, 'count': count} for name, count in co_author_counts.most_common(10)]


class PublicationVisualizer:
    
    def __init__(self, stats):
        self.stats = stats
        # Set style
        style.use('seaborn-v0_8-darkgrid')
        sns.set_palette("husl")
    
    def plot_publications_over_time(self, save_path: Optional[str] = None) -> str:
        """Plot total publications over time for the group"""
        trends = self.stats.yearly_trends()
        
        if not trends or 'years' not in trends:
            return None
        
        fig, ax = plt.subplots(figsize=(12, 6))
        ax.plot(trends['years'], trends['publications'], marker='o', linewidth=2, markersize=6)
        ax.fill_between(trends['years'], trends['publications'], alpha=0.3)
        ax.set_xlabel('Year', fontsize=12, fontweight='bold')
        ax.set_ylabel('Number of Publications', fontsize=12, fontweight='bold')
        ax.set_title('Group Publications Over Time', fontsize=14, fontweight='bold')
        ax.grid(True, alpha=0.3)
        
        # Rotate x-axis labels if many years
        if len(trends['years']) > 10:
            plt.xticks(rotation=45)
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        
        # Convert to base64 for embedding in UI
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=300, bbox_inches='tight')
        img_buffer.seek(0)
        img_data = base64.b64encode(img_buffer.read()).decode()
        plt.close()
        
        return img_data
    
    def plot_individual_comparison(self, save_path: Optional[str] = None) -> str:
        """Compare key metrics across all individuals"""
        comparison_df = self.stats.comparison_stats()
        
        fig, axes = plt.subplots(2, 2, figsize=(14, 10))
        
        # Total Publications
        ax1 = axes[0, 0]
        comparison_df.plot(x='name', y='total_publications', kind='barh', ax=ax1, color='skyblue')
        ax1.set_xlabel('Number of Publications', fontweight='bold')
        ax1.set_title('Total Publications', fontweight='bold')
        ax1.grid(axis='x', alpha=0.3)
        
        # Total Citations
        ax2 = axes[0, 1]
        comparison_df.plot(x='name', y='total_citations', kind='barh', ax=ax2, color='lightcoral')
        ax2.set_xlabel('Total Citations', fontweight='bold')
        ax2.set_title('Total Citations', fontweight='bold')
        ax2.grid(axis='x', alpha=0.3)
        
        # H-Index
        ax3 = axes[1, 0]
        comparison_df.plot(x='name', y='h_index', kind='barh', ax=ax3, color='lightgreen')
        ax3.set_xlabel('H-Index', fontweight='bold')
        ax3.set_title('H-Index Comparison', fontweight='bold')
        ax3.grid(axis='x', alpha=0.3)
        
        # I10-Index
        ax4 = axes[1, 1]
        comparison_df.plot(x='name', y='i10_index', kind='barh', ax=ax4, color='orange')
        ax4.set_xlabel('I10-Index', fontweight='bold')
        ax4.set_title('I10-Index Comparison', fontweight='bold')
        ax4.grid(axis='x', alpha=0.3)
        
        plt.suptitle('How Geeky Are My Friends? - Group Comparison', fontsize=16, fontweight='bold', y=0.998)
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        
        # Convert to base64
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=300, bbox_inches='tight')
        img_buffer.seek(0)
        img_data = base64.b64encode(img_buffer.read()).decode()
        plt.close()
        
        return img_data
    
    def plot_individual_timeline(self, name: str, save_path: Optional[str] = None) -> str:
        """Plot publication timeline for an individual"""
        person_stats = self.stats.individual_stats(name)
        
        if not person_stats or 'papers_per_year' not in person_stats:
            return None
        
        papers_by_year = person_stats['papers_per_year']
        years = sorted([int(y) for y in papers_by_year.keys() if y is not None])
        counts = [papers_by_year.get(str(y), 0) for y in years]
        
        fig, ax = plt.subplots(figsize=(10, 5))
        bars = ax.bar(years, counts, color='steelblue', edgecolor='navy', linewidth=1.5)
        ax.set_xlabel('Year', fontsize=12, fontweight='bold')
        ax.set_ylabel('Publications', fontsize=12, fontweight='bold')
        ax.set_title(f'{name} - Publication Timeline', fontsize=14, fontweight='bold')
        ax.grid(axis='y', alpha=0.3)
        
        # Add value labels on bars
        for bar, count in zip(bars, counts):
            if count > 0:
                ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.1,
                       str(count), ha='center', va='bottom', fontweight='bold')
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=300, bbox_inches='tight')
        img_buffer.seek(0)
        img_data = base64.b64encode(img_buffer.read()).decode()
        plt.close()
        
        return img_data
    
    def plot_top_venues(self, name: str, save_path: Optional[str] = None) -> str:
        """Plot top publication venues for an individual"""
        person_stats = self.stats.individual_stats(name)
        
        if not person_stats or 'top_venues' not in person_stats:
            return None
        
        venues = person_stats['top_venues']
        if not venues:
            return None
        
        venues_df = pd.DataFrame(venues)
        
        fig, ax = plt.subplots(figsize=(10, 6))
        venues_df.plot(x='venue', y='count', kind='barh', ax=ax, color='coral')
        ax.set_xlabel('Number of Publications', fontsize=12, fontweight='bold')
        ax.set_title(f'{name} - Top Publication Venues', fontsize=14, fontweight='bold')
        ax.grid(axis='x', alpha=0.3)
        plt.xticks(rotation=45, ha='right')
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=300, bbox_inches='tight')
        img_buffer.seek(0)
        img_data = base64.b64encode(img_buffer.read()).decode()
        plt.close()
        
        return img_data
    
    def plot_citations_distribution(self, save_path: Optional[str] = None) -> str:
        df = self.stats.df
        
        if df.empty or df['citations'].sum() == 0:
            return None
        
        fig, axes = plt.subplots(1, 2, figsize=(14, 5))
        
        # Histogram
        ax1 = axes[0]
        ax1.hist(df['citations'], bins=50, color='purple', alpha=0.7, edgecolor='black')
        ax1.set_xlabel('Number of Citations', fontweight='bold')
        ax1.set_ylabel('Frequency', fontweight='bold')
        ax1.set_title('Distribution of Citations', fontweight='bold')
        ax1.grid(alpha=0.3)
        
        # Box plot by person
        ax2 = axes[1]
        if df['name'].nunique() <= 10:  # Only if reasonable number of people
            df.boxplot(column='citations', by='name', ax=ax2)
            ax2.set_title('Citation Distribution by Person', fontweight='bold')
            ax2.set_xlabel('')
            plt.suptitle('')
            plt.xticks(rotation=45, ha='right')
        else:
            ax2.text(0.5, 0.5, 'Too many people to display', ha='center', va='center', transform=ax2.transAxes)
            ax2.set_title('Citation Distribution by Person (Top 10 Only)', fontweight='bold')
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
        
        img_buffer = io.BytesIO()
        plt.savefig(img_buffer, format='png', dpi=300, bbox_inches='tight')
        img_buffer.seek(0)
        img_data = base64.b64encode(img_buffer.read()).decode()
        plt.close()
        
        return img_data

