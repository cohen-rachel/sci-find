import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserRoundIcon, BookOpenCheckIcon } from "lucide-react";
import { api } from "@/lib/api";
import { dataUrlFromBase64, formatNumber } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { ScientistDetailResponse, ScientistsResponse } from "@/types";

export const ProfilesPage = () => {
  const [selected, setSelected] = useState<string>("");

  const { data: scientistsResp, isLoading: loadingList } = useQuery<ScientistsResponse>({
    queryKey: ["scientists"],
    queryFn: api.listScientists,
  });

  const scientistNames = scientistsResp?.scientists.map((person) => person.name) ?? [];

  useEffect(() => {
    if (!selected && scientistNames.length) {
      setSelected(scientistNames[0]);
    }
  }, [selected, scientistNames]);

  const {
    data: detail,
    isLoading: loadingDetail,
    isError,
    error,
    refetch,
  } = useQuery<ScientistDetailResponse, Error>({
    queryKey: ["scientist", selected],
    queryFn: () => api.getScientist(selected),
    enabled: Boolean(selected),
    retry: false,
  });

  const stats = detail?.stats;
  const profile = detail?.profile;
  const timelineImg = dataUrlFromBase64(detail?.visualizations?.timeline);
  const venuesImg = dataUrlFromBase64(detail?.visualizations?.top_venues);

  return (
    <section className="space-y-8">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <UserRoundIcon className="h-5 w-5" />
          <span className="text-sm uppercase tracking-widest">Profiles</span>
        </div>
        <h1 className="text-3xl font-semibold">Individual deep dive</h1>
        <p className="text-muted-foreground">
          Inspect publication timelines, top venues, and citation outliers for each cached researcher.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-[280px_auto]">
        <Card>
          <CardHeader>
            <CardTitle>Select a scientist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={selected} onValueChange={setSelected} disabled={!scientistNames.length}>
              <SelectTrigger>
                <SelectValue placeholder={loadingList ? "Loading..." : "Choose a scientist"} />
              </SelectTrigger>
              <SelectContent>
                {scientistNames.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!scientistNames.length && (
              <p className="text-sm text-muted-foreground">No cached scientists yet. Add some first.</p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          {isError && (
            <Alert variant="destructive">
              <AlertTitle>Unable to load profile</AlertTitle>
              <AlertDescription className="space-y-2">
                <p>{error instanceof Error ? error.message : "Unknown error"}</p>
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

          <div className="grid gap-4 md:grid-cols-4">
            {[
              { label: "Publications", value: stats?.total_publications },
              { label: "Citations", value: stats?.total_citations },
              { label: "H-index", value: stats?.h_index },
              { label: "i10-index", value: stats?.i10_index },
            ].map((metric) => (
              <Card key={metric.label}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{metric.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingDetail ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <div className="text-2xl font-semibold">{formatNumber(metric.value)}</div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Publication timeline</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingDetail ? (
                  <Skeleton className="h-72 w-full" />
                ) : timelineImg ? (
                  <img src={timelineImg} alt={`${selected} timeline`} className="h-auto w-full rounded border bg-white" />
                ) : (
                  <p className="text-sm text-muted-foreground">Timeline not available.</p>
                )}
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Top venues</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingDetail ? (
                  <Skeleton className="h-72 w-full" />
                ) : venuesImg ? (
                  <img src={venuesImg} alt={`${selected} venues`} className="h-auto w-full rounded border bg-white" />
                ) : (
                  <p className="text-sm text-muted-foreground">No venue data.</p>
                )}
              </CardContent>
            </Card>
          </div>

          {stats?.most_cited_paper && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-3">
                <BookOpenCheckIcon className="h-6 w-6 text-primary" />
                <div>
                  <CardTitle>Most cited paper</CardTitle>
                  <p className="text-sm text-muted-foreground">Directly computed from the cached publications.</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-lg font-semibold">{stats.most_cited_paper.title}</p>
                <p className="text-sm text-muted-foreground">
                  Year: {stats.most_cited_paper.year ?? "N/A"} · Citations:{" "}
                  {formatNumber(stats.most_cited_paper.citations)}
                </p>
                {profile?.affiliation && (
                  <p className="text-sm text-muted-foreground">Affiliation: {profile.affiliation}</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
};

