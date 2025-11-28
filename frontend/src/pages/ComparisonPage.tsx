import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpDownIcon, MedalIcon } from "lucide-react";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { ComparisonRow } from "@/types";

export const ComparisonPage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["scientists"],
    queryFn: api.listScientists,
  });

  const rows: ComparisonRow[] = useMemo(() => {
    if (!data?.scientists?.length) return [];
    return data.scientists.map((person) => {
      const publications = person.publications ?? [];
      const totalCitations =
        person.citation_count ??
        publications.reduce((sum, pub) => sum + (pub.num_citations ?? 0), 0);
      const totalPublications = person.paper_count ?? publications.length;
      return {
        name: person.name,
        total_publications: totalPublications,
        total_citations: totalCitations,
        avg_citations_per_paper: totalPublications ? totalCitations / totalPublications : 0,
        h_index: person.h_index ?? 0,
        i10_index: person.i10_index ?? 0,
      };
    });
  }, [data]);

  const sortedRows = useMemo(
    () => [...rows].sort((a, b) => b.total_citations - a.total_citations),
    [rows],
  );

  const leaders = useMemo(() => {
    if (!rows.length) return [];
    const byPublications = [...rows].sort((a, b) => b.total_publications - a.total_publications)[0];
    const byCitations = [...rows].sort((a, b) => b.total_citations - a.total_citations)[0];
    const byHIndex = [...rows].sort((a, b) => b.h_index - a.h_index)[0];
    return [
      { label: "Most publications", person: byPublications, metric: `${byPublications?.total_publications ?? 0}` },
      { label: "Most citations", person: byCitations, metric: `${byCitations?.total_citations ?? 0}` },
      { label: "Highest h-index", person: byHIndex, metric: `${byHIndex?.h_index ?? 0}` },
    ];
  }, [rows]);

  return (
    <section className="space-y-8">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <ArrowUpDownIcon className="h-5 w-5" />
          <span className="text-sm uppercase tracking-widest">Comparison</span>
        </div>
        <h1 className="text-3xl font-semibold">Benchmark the cohort</h1>
        <p className="text-muted-foreground">
          Sortable metrics to see who leads the pack, powered entirely by the cached stats computed on the backend.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {leaders.map(({ label, person, metric }) => (
          <Card key={label}>
            <CardHeader className="flex items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <MedalIcon className="h-5 w-5 text-amber-500" />
            </CardHeader>
            <CardContent>
              {person ? (
                <>
                  <div className="text-2xl font-semibold">{person.name}</div>
                  <p className="text-sm text-muted-foreground">{metric}</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No data yet.</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Comparison table</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading comparison data...</p>
          ) : !sortedRows.length ? (
            <p className="text-sm text-muted-foreground">No scientists available yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Publications</TableHead>
                  <TableHead className="text-right">Citations</TableHead>
                  <TableHead className="text-right">Avg cit/paper</TableHead>
                  <TableHead className="text-right">H-index</TableHead>
                  <TableHead className="text-right">i10-index</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((row, index) => (
                  <TableRow key={row.name}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span>{row.name}</span>
                        {index === 0 && <Badge variant="outline">Top</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{formatNumber(row.total_publications)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.total_citations)}</TableCell>
                    <TableCell className="text-right">
                      {row.avg_citations_per_paper ? row.avg_citations_per_paper.toFixed(1) : "0.0"}
                    </TableCell>
                    <TableCell className="text-right">{formatNumber(row.h_index)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.i10_index)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

