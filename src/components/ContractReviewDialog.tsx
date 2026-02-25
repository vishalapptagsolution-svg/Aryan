import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FileSignature, X, CheckCircle2, CalendarDays, Users, CreditCard } from "lucide-react";

export interface ContractFormData {
  parties: string;
  startDate: string;
  endDate: string;
  paymentTerms: string;
  summaryText: string;
  status: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formData: ContractFormData;
  setFormData: (data: ContractFormData) => void;
  onSave: () => void;
  onCancel: () => void;
}

export default function ContractReviewDialog({ open, onOpenChange, formData, setFormData, onSave, onCancel }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-primary" /> Review Contract Data
          </DialogTitle>
          <p className="text-sm text-muted-foreground">AI has extracted the following contract details. Please review and adjust before saving.</p>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Parties */}
          <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-4">
            <Label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <Users className="h-3.5 w-3.5" /> Parties Involved (Required)
            </Label>
            <Input
              placeholder="e.g. Acme Corp & Beta Ltd"
              value={formData.parties}
              onChange={(e) => setFormData({ ...formData, parties: e.target.value })}
            />
          </div>

          {/* Contract Status */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contract Status</Label>
            <div className="flex gap-2">
              {["active", "pending", "expired"].map((s) => (
                <Badge
                  key={s}
                  variant="secondary"
                  className={`cursor-pointer capitalize px-3 py-1.5 text-xs transition-all ${
                    formData.status === s
                      ? s === "active" ? "bg-success/20 text-success ring-2 ring-success/30"
                      : s === "pending" ? "bg-warning/20 text-warning ring-2 ring-warning/30"
                      : "bg-destructive/20 text-destructive ring-2 ring-destructive/30"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  onClick={() => setFormData({ ...formData, status: s })}
                >
                  {s}
                </Badge>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs">
                <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /> Start Date
              </Label>
              <Input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs">
                <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" /> End Date
              </Label>
              <Input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
            </div>
          </div>

          {/* Payment Terms */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5 text-xs">
              <CreditCard className="h-3.5 w-3.5 text-muted-foreground" /> Payment Terms
            </Label>
            <Input
              placeholder="e.g. Net 30, Monthly, Quarterly"
              value={formData.paymentTerms}
              onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
            />
          </div>

          {/* AI Summary */}
          <div className="space-y-1.5">
            <Label className="text-xs">AI Summary</Label>
            <Textarea rows={4} value={formData.summaryText} onChange={(e) => setFormData({ ...formData, summaryText: e.target.value })} />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}><X className="h-4 w-4 mr-1" /> Cancel & Delete</Button>
          <Button className="gradient-primary text-primary-foreground" onClick={onSave}><FileSignature className="h-4 w-4 mr-1" /> Save Contract</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
