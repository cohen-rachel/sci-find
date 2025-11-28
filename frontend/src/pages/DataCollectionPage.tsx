import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BeakerIcon, Loader2Icon, UsersIcon } from "lucide-react";
import { api } from "@/lib/api";
import { parseYearsInput } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { CollectRequest } from "@/types";

export const DataCollectionPage = () => {
  const [namesInput, setNamesInput] = useState("");
  const [yearsInput, setYearsInput] = useState("");
  const [useGoogle, setUseGoogle] = useState(false);
  const [useSemantic, setUseSemantic] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const queryClient = useQueryClient();

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["scientists"],
    queryFn: api.listScientists,
  });

  const mutation = useMutation({
    mutationFn: (payload: CollectRequest) => api.collect(payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["scientists"] });
      setNamesInput("");
      setFeedback({
        type: "success",
        message: `Collected data for ${response.count} scientist${response.count === 1 ? "" : "s"}.`,
      });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Collection failed. Please try again.",
      });
    },
  });

  const scientists = data?.scientists ?? [];

  const citationsTotal = useMemo(
    () => scientists.reduce((sum, person) => sum + (person.citation_count ?? 0), 0),
    [scientists],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const names = namesInput
      .split("\n")
      .map((name) => name.trim())
      .filter(Boolean);

    if (!names.length) {
      setFeedback({ type: "error", message: "Please add at least one scientist name." });
      return;
    }

    if (!useGoogle && !useSemantic) {
      setFeedback({ type: "error", message: "Enable at least one data source." });
      return;
    }

    const years = parseYearsInput(yearsInput);

    setFeedback(null);
    mutation.mutate({
      names,
      years,
      // use_google: useGoogle,
      use_semantic: useSemantic,
    });
  };

  return (
    <section className="space-y-8">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <BeakerIcon className="h-5 w-5" />
          <span className="text-sm uppercase tracking-widest">Data Collection</span>
        </div>
        <h1 className="text-3xl font-semibold">Ingest new scientists</h1>
        <p className="text-muted-foreground">
          Fetch publications from Semantic Scholar, then keep them cached for downstream
          visualizations.
        </p>
      </header>

      {feedback && (
        <Alert variant={feedback.type === "error" ? "destructive" : "success"}>
          <AlertTitle>{feedback.type === "error" ? "Something went wrong" : "Success"}</AlertTitle>
          <AlertDescription>{feedback.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add scientists</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="names">Researcher names</Label>
                <Textarea
                  id="names"
                  placeholder="Ada Lovelace&#10;Albert Einstein&#10;Fei-Fei Li"
                  value={namesInput}
                  onChange={(event) => setNamesInput(event.target.value)}
                  rows={6}
                />
                <p className="text-sm text-muted-foreground">
                  One scientist per line. We will resolve duplicates automatically.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="years">Filter by year(s)</Label>
                <Input
                  id="years"
                  placeholder="e.g. 2020-2024 or 2018,2021"
                  value={yearsInput}
                  onChange={(event) => setYearsInput(event.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Leave blank to ingest all available years.
                </p>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-3">
                  {/* <Switch checked={useGoogle} onCheckedChange={(value: boolean) => setUseGoogle(value)} />
                  <div>
                    <p className="text-sm font-medium">Google Scholar</p>
                    <p className="text-xs text-muted-foreground">Scraper (best coverage)</p>
                  </div> */}
                </label>
                {/* <label className="flex items-center gap-3">
                  <Switch checked={useSemantic} onCheckedChange={(value: boolean) => setUseSemantic(value)} />
                  <div>
                    <p className="text-sm font-medium">Semantic Scholar</p>
                    <p className="text-xs text-muted-foreground">Official API fallback</p>
                  </div>
                </label> */}
              </div>

              <div className="flex items-center gap-3">
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
                  Search & collect
                </Button>
                <p className="text-sm text-muted-foreground">
                  We cache responses locally under `/cache`.
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Current scientists</CardTitle>
              <p className="text-sm text-muted-foreground">
                {isLoading ? "Loading..." : `${scientists.length} cached profiles`}
              </p>
            </div>
            <Badge variant="secondary" className="flex items-center gap-1">
              <UsersIcon className="h-3.5 w-3.5" />
              {scientists.length}
            </Badge>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[30rem] pr-4">
              <div className="space-y-4">
                {(isLoading || isFetching) && !scientists.length ? (
                  <p className="text-sm text-muted-foreground">Fetching cached scientists...</p>
                ) : (
                  scientists.map((person) => (
                    <div key={person.name} className="rounded-lg border bg-card/60 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold">{person.name}</p>
                          {person.affiliation && (
                            <p className="text-sm text-muted-foreground">{person.affiliation}</p>
                          )}
                        </div>
                        <Badge variant="outline">{person.source ?? "local cache"}</Badge>
                      </div>
                      <dl className="mt-3 grid gap-4 text-sm md:grid-cols-3">
                        <div>
                          <dt className="text-muted-foreground">Publications</dt>
                          <dd className="font-semibold">{person.paper_count ?? person.publications?.length ?? 0}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Citations</dt>
                          <dd className="font-semibold">{person.citation_count ?? 0}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">H-index</dt>
                          <dd className="font-semibold">{person.h_index ?? "—"}</dd>
                        </div>
                      </dl>
                    </div>
                  ))
                )}

                {!isLoading && !scientists.length && (
                  <div className="rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
                    No cached scientists yet. Add some using the form.
                  </div>
                )}
              </div>
            </ScrollArea>
            {scientists.length > 0 && (
              <div className="mt-4 text-sm text-muted-foreground">
                Tracking {scientists.length} scientists with a combined {citationsTotal.toLocaleString()} citations.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

