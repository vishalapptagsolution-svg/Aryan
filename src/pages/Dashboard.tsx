import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileText, FileSignature, IndianRupee, AlertTriangle, ArrowUpRight, Clock,
} from "lucide-react";
import { fetchDashboardStats } from "@/lib/api";

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { title: "Total Invoices", value: stats?.totalInvoices ?? 0, icon: FileText, color: "text-primary", bg: "bg-primary/10" },
    { title: "Pending Payments", value: `₹${(stats?.pendingAmount ?? 0).toLocaleString()}`, icon: IndianRupee, color: "text-warning", bg: "bg-warning/10" },
    { title: "Active Contracts", value: stats?.activeContracts ?? 0, icon: FileSignature, color: "text-success", bg: "bg-success/10" },
    { title: "Due This Week", value: stats?.dueThisWeek ?? 0, icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your document processing activity</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
              <div className="mt-3">
                {loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <p className="text-2xl font-bold">{stat.value}</p>
                )}
                <p className="text-xs text-muted-foreground mt-0.5">{stat.title}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Recent Uploads
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : stats?.recentDocs?.length === 0 ? (
            <p className="text-center py-10 text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <div className="space-y-1">
              {stats?.recentDocs?.map((doc: any, i: number) => (
                <div key={i} className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="rounded-md bg-primary/10 p-2">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{doc.file_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{doc.type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <Badge
                      variant="secondary"
                      className={
                        doc.status === "saved"
                          ? "bg-success/15 text-success border-0 text-xs"
                          : "bg-warning/15 text-warning border-0 text-xs"
                      }
                    >
                      {doc.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground w-24 text-right">
                      {new Date(doc.upload_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
