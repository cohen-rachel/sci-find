import { useQuery } from "@tanstack/react-query";
import { BarChart2Icon, Loader2Icon, TrendingUpIcon } from "lucide-react";
import { api } from "@/lib/api";
import { dataUrlFromBase64, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { OverviewResponse } from "@/types";

export const GroupOverviewPage = () => {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery<OverviewResponse, Error>({
    queryKey: ["overview"],
    queryFn: api.getOverview,
    retry: false,
  });

  const stats = data?.stats;
  const publicationsChart = dataUrlFromBase64(data?.visualizations?.publications_over_time);
  const citationsChart = dataUrlFromBase64(data?.visualizations?.citation_distribution);

  return (
    <section className="space-y-8">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <TrendingUpIcon className="h-5 w-5" />
          <span className="text-sm uppercase tracking-widest">Group overview</span>
        </div>
        <h1 className="text-3xl font-semibold">Cohort snapshot</h1>
        <p className="text-muted-foreground">
          High-level metrics across the cached scientist cohort. Visualizations reuse the Matplotlib assets generated
          by the Python backend so the dashboard and analytics stay in sync.
        </p>
      </header>

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Unable to load overview</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{error instanceof Error ? error.message : "Unknown error occurred."}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Try again
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total scientists", value: stats?.total_people, suffix: "" },
          { label: "Total publications", value: stats?.total_publications, suffix: "" },
          { label: "Total citations", value: stats?.total_citations, suffix: "" },
          { label: "Avg. papers/person", value: stats?.avg_publications_per_person, suffix: "" },
        ].map((metric) => (
          <Card key={metric.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{metric.label}</CardTitle>
              <BarChart2Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="text-2xl font-bold">{formatNumber(metric.value)}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Publications over time</CardTitle>
              <p className="text-sm text-muted-foreground">
                Direct export from the Python `PublicationVisualizer`.
              </p>
            </div>
            {isFetching && <Loader2Icon className="h-4 w-4 animate-spin text-muted-foreground" />}
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : publicationsChart ? (
              <img
                src={publicationsChart}
                alt="Publications over time"
                className="h-auto w-full rounded-lg border bg-white object-contain"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No chart data available yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Citation distribution</CardTitle>
              <p className="text-sm text-muted-foreground">Histogram + per-author spread from Matplotlib.</p>
            </div>
            {isFetching && <Loader2Icon className="h-4 w-4 animate-spin text-muted-foreground" />}
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : citationsChart ? (
              <img
                src={citationsChart}
                alt="Citation distribution"
                className="h-auto w-full rounded-lg border bg-white object-contain"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No citation distribution available.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

