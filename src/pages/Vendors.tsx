import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Building2, Plus, Trash2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { fetchVendors, createVendor, deleteVendor as deleteVendorApi, type Vendor } from "@/lib/api";

export default function Vendors() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [newVendorName, setNewVendorName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  const loadVendors = () => {
    setLoading(true);
    fetchVendors()
      .then(setVendors)
      .catch((e) => toast({ title: "Error loading vendors", description: e.message, variant: "destructive" }))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadVendors(); }, []);

  const filtered = vendors.filter((v) =>
    v.vendor_name.toLowerCase().includes(search.toLowerCase())
  );

  const addVendor = async () => {
    if (!newVendorName.trim()) return;
    setCreating(true);
    try {
      await createVendor(newVendorName.trim());
      setNewVendorName("");
      setDialogOpen(false);
      toast({ title: "Vendor added" });
      loadVendors();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteVendorApi(id);
      toast({ title: "Vendor deleted" });
      loadVendors();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your vendor directory</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" /> All Vendors
            </CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search vendors..." className="pl-9 w-56" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gradient-primary text-primary-foreground gap-1">
                    <Plus className="h-4 w-4" /> Add Vendor
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Add New Vendor</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="vendorName">Vendor Name</Label>
                      <Input id="vendorName" placeholder="Enter vendor name" value={newVendorName} onChange={(e) => setNewVendorName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addVendor()} />
                    </div>
                    <Button onClick={addVendor} className="w-full gradient-primary text-primary-foreground" disabled={creating}>
                      {creating ? "Adding..." : "Add Vendor"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor Name</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.vendor_name}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(v.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(v.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {!loading && filtered.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">No vendors found.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
