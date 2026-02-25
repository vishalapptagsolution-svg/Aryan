import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, X } from "lucide-react";
import type { Vendor } from "@/lib/api";

export interface InvoiceFormData {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: string;
  taxAmount: string;
  vendor: string;
  newVendor: string;
  summaryText: string;
  items: { description: string; amount: string | number }[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: InvoiceFormData;
  setFormData: (data: InvoiceFormData) => void;
  vendors: Vendor[];
  onSave: () => void;
  onCancel: () => void;
}

export default function InvoiceReviewDialog({ open, onOpenChange, formData, setFormData, vendors, onSave, onCancel }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-success" /> Review Invoice Data
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2 rounded-lg border border-warning/30 bg-warning/5 p-3">
            <Label className="text-warning font-semibold text-xs uppercase tracking-wider">⚠ Vendor / Company Name (Required)</Label>
            <Select value={formData.vendor} onValueChange={(v) => setFormData({ ...formData, vendor: v })}>
              <SelectTrigger><SelectValue placeholder="Select existing vendor..." /></SelectTrigger>
              <SelectContent>
                {vendors.map((v) => (<SelectItem key={v.id} value={v.vendor_name}>{v.vendor_name}</SelectItem>))}
                <SelectItem value="__new__">+ Add New Vendor</SelectItem>
              </SelectContent>
            </Select>
            {formData.vendor === "__new__" && (
              <Input placeholder="Enter new vendor name" value={formData.newVendor} onChange={(e) => setFormData({ ...formData, newVendor: e.target.value })} />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label className="text-xs">Invoice Number</Label><Input value={formData.invoiceNumber} onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Invoice Date</Label><Input type="date" value={formData.invoiceDate} onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Due Date</Label><Input type="date" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} /></div>
            <div className="space-y-1.5"><Label className="text-xs">Total Amount (₹)</Label><Input type="number" value={formData.totalAmount} onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })} /></div>
            <div className="space-y-1.5 col-span-2"><Label className="text-xs">Tax Amount (₹)</Label><Input type="number" value={formData.taxAmount} onChange={(e) => setFormData({ ...formData, taxAmount: e.target.value })} /></div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">AI Summary</Label>
            <Textarea rows={3} value={formData.summaryText} onChange={(e) => setFormData({ ...formData, summaryText: e.target.value })} />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider">Line Items</Label>
            <div className="rounded-lg border bg-background overflow-hidden">
              {formData.items.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">No items extracted.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Description</th>
                      <th className="px-3 py-2 text-right font-medium w-32">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {formData.items.map((item, index) => (
                      <tr key={index}>
                        <td className="p-2">
                          <Input
                            value={item.description}
                            onChange={(e) => {
                              const newItems = [...formData.items];
                              newItems[index].description = e.target.value;
                              setFormData({ ...formData, items: newItems });
                            }}
                            className="h-8 shadow-none"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            value={item.amount}
                            onChange={(e) => {
                              const newItems = [...formData.items];
                              newItems[index].amount = e.target.value;
                              setFormData({ ...formData, items: newItems });
                            }}
                            className="h-8 shadow-none text-right"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full rounded-none border-t text-xs h-8"
                onClick={() => setFormData({ ...formData, items: [...formData.items, { description: "", amount: "" }] })}
              >
                + Add Item
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}><X className="h-4 w-4 mr-1" /> Cancel & Delete</Button>
          <Button className="gradient-primary text-primary-foreground" onClick={onSave}><CheckCircle2 className="h-4 w-4 mr-1" /> Save Invoice</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
