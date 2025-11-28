import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, RefreshCwIcon, ServerIcon, ShieldCheckIcon } from "lucide-react";
import { api, apiClient } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { ScientistsResponse } from "@/types";

const downloadFile = (filename: string, content: BlobPart, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const SettingsPage = () => {
  const { data } = useQuery<ScientistsResponse>({
    queryKey: ["scientists"],
    queryFn: api.listScientists,
  });

  const [healthStatus, setHealthStatus] = useState<"idle" | "checking" | "ok" | "error">("idle");
  const [healthMessage, setHealthMessage] = useState("");

  const handleExportJson = () => {
    if (!data?.scientists?.length) return;
    downloadFile("scifind-scientists.json", JSON.stringify(data.scientists, null, 2), "application/json");
  };

  const handleExportCsv = () => {
    if (!data?.scientists?.length) return;
    const headers = [
      "name",
      "publications",
      "citations",
      "h_index",
      "i10_index",
      "source",
      "collected_at",
    ];
    const rows = data.scientists.map((person) => [
      person.name ?? "",
      person.paper_count ?? person.publications?.length ?? 0,
      person.citation_count ?? 0,
      person.h_index ?? "",
      person.i10_index ?? "",
      person.source ?? "",
      person.collected_at ?? "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const cell = String(value ?? "");
            return `"${cell.replace(/"/g, '""')}"`;
          })
          .join(","),
      )
      .join("\n");
    downloadFile("scifind-scientists.csv", csv, "text/csv");
  };

  const checkHealth = async () => {
    setHealthStatus("checking");
    setHealthMessage("");
    try {
      const { data: payload } = await apiClient.get<{ status: string }>("/health");
      setHealthStatus("ok");
      setHealthMessage(`Backend responded with status: ${payload.status}`);
    } catch (err) {
      setHealthStatus("error");
      setHealthMessage(err instanceof Error ? err.message : "Unknown error");
    }
  };

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
          <ShieldCheckIcon className="h-5 w-5" />
          <span className="text-sm uppercase tracking-widest">Settings</span>
        </div>
        <h1 className="text-3xl font-semibold">Operations & data hygiene</h1>
        <p className="text-muted-foreground">
          Export cached datasets, verify the FastAPI service, and review how to clear or regenerate the local cache.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Data exports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Export everything that&apos;s currently stored under `cache`. The downloads are simple snapshots of the
              existing JSON payloads.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={handleExportJson} disabled={!data?.scientists?.length}>
                <DownloadIcon className="mr-2 h-4 w-4" />
                JSON export
              </Button>
              <Button variant="secondary" onClick={handleExportCsv} disabled={!data?.scientists?.length}>
                <DownloadIcon className="mr-2 h-4 w-4" />
                CSV export
              </Button>
            </div>
            {!data?.scientists?.length && (
              <p className="text-xs text-muted-foreground">Add scientists first to enable exports.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Backend health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Ping the FastAPI instance powering this UI. Useful when running the React dev server separately from
              the backend.
            </p>
            <Button onClick={checkHealth} disabled={healthStatus === "checking"}>
              <ServerIcon className="mr-2 h-4 w-4" />
              {healthStatus === "checking" ? "Checking..." : "Check /health"}
            </Button>
            {healthStatus !== "idle" && (
              <Alert variant={healthStatus === "error" ? "destructive" : "success"}>
                <AlertTitle>{healthStatus === "error" ? "Backend unreachable" : "Backend looks good"}</AlertTitle>
                <AlertDescription>{healthMessage}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Clear cache / reset data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Relies on JSON files inside `cache`. To wipe
            everything, stop the backend and remove those files manually:
          </p>
          <pre className="rounded-lg bg-muted p-4 text-xs text-foreground">
            rm cache/*.json
          </pre>
          <p>Restart the backend afterwards and refresh this dashboard to pick up the change.</p>
          <Alert>
            <AlertTitle>Tip</AlertTitle>
            <AlertDescription>
              If you prefer a one-click button here, expose a DELETE endpoint in `backend/app.py` and wire it up just
              like the export/download interactions above.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center gap-3">
          <RefreshCwIcon className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Developer notes</CardTitle>
            <p className="text-sm text-muted-foreground">
              Commands to run the new stack during local development.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-2 pl-4 text-sm">
            <li>Start FastAPI: `uvicorn backend.app:app --reload --port 8000`</li>
            <li>Install frontend deps: `cd frontend && npm install`</li>
            <li>Run the React dev server: `npm run dev`</li>
          </ol>
        </CardContent>
      </Card>
    </section>
  );
};

