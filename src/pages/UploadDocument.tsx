import { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileUp, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  fetchVendors, createVendor, uploadDocument, deleteDocument,
  updateDocumentStatus, createInvoice, createContract, type Vendor, type Document,
} from "@/lib/api";
import { extractDocument } from "@/lib/ai";
import InvoiceReviewDialog, { type InvoiceFormData } from "@/components/InvoiceReviewDialog";
import ContractReviewDialog, { type ContractFormData } from "@/components/ContractReviewDialog";

export default function UploadDocument() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showInvoicePopup, setShowInvoicePopup] = useState(false);
  const [showContractPopup, setShowContractPopup] = useState(false);
  const [docType, setDocType] = useState<"invoice" | "contract">("invoice");
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [currentDoc, setCurrentDoc] = useState<Document | null>(null);
  const { toast } = useToast();

  const [invoiceForm, setInvoiceForm] = useState<InvoiceFormData>({
    invoiceNumber: "", invoiceDate: "", dueDate: "", totalAmount: "", taxAmount: "",
    vendor: "", newVendor: "", summaryText: "", items: [],
  });

  const [contractForm, setContractForm] = useState<ContractFormData>({
    parties: "", startDate: "", endDate: "", paymentTerms: "", summaryText: "", status: "active",
  });

  useEffect(() => {
    fetchVendors().then(setVendors).catch(console.error);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) setFile(droppedFile);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const doc = await uploadDocument(file, docType);
      setCurrentDoc(doc);

      let extracted: any = {};
      try {
        extracted = await extractDocument(doc.id, doc.file_url, docType);
        toast({ title: "AI extraction complete", description: "Fields have been auto-filled. Please review." });
      } catch (aiError: any) {
        console.error("AI extraction failed:", aiError);
        toast({ title: "AI extraction failed", description: "Please fill in the fields manually.", variant: "destructive" });
      }

      // Use AI-detected type, fallback to user selection
      const resolvedType = extracted.detected_type || docType;

      if (resolvedType === "invoice") {
        setInvoiceForm({
          invoiceNumber: extracted.invoice_number || "",
          invoiceDate: extracted.invoice_date || "",
          dueDate: extracted.due_date || "",
          totalAmount: extracted.total_amount?.toString() || "",
          taxAmount: extracted.tax_amount?.toString() || "",
          vendor: "", newVendor: "",
          summaryText: extracted.summary_text || "",
          items: extracted.items || [],
        });
        setShowInvoicePopup(true);
      } else {
        setContractForm({
          parties: extracted.parties || "",
          startDate: extracted.start_date || "",
          endDate: extracted.end_date || "",
          paymentTerms: extracted.payment_terms || "",
          summaryText: extracted.summary_text || "",
          status: "active",
        });
        setShowContractPopup(true);
      }
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    }
    setProcessing(false);
  };

  const handleSaveInvoice = async () => {
    if (!currentDoc) return;
    const vendorName = invoiceForm.vendor === "__new__" ? invoiceForm.newVendor : invoiceForm.vendor;
    if (!vendorName) {
      toast({ title: "Vendor required", description: "Please select or enter a vendor name.", variant: "destructive" });
      return;
    }

    try {
      let vendorId = invoiceForm.vendor !== "__new__"
        ? vendors.find((v) => v.vendor_name === invoiceForm.vendor)?.id
        : undefined;

      if (!vendorId) {
        const newVendor = await createVendor(vendorName);
        vendorId = newVendor.id;
        setVendors([...vendors, newVendor]);
      }

      await createInvoice({
        document_id: currentDoc.id,
        vendor_id: vendorId!,
        invoice_number: invoiceForm.invoiceNumber || "N/A",
        invoice_date: invoiceForm.invoiceDate || new Date().toISOString().split("T")[0],
        due_date: invoiceForm.dueDate || new Date().toISOString().split("T")[0],
        total_amount: parseFloat(invoiceForm.totalAmount) || 0,
        tax_amount: parseFloat(invoiceForm.taxAmount) || 0,
        payment_status: "pending",
        summary_text: invoiceForm.summaryText,
        items: invoiceForm.items,
        confidence_score: 0,
      });

      await updateDocumentStatus(currentDoc.id, "saved");
      toast({ title: "Invoice saved!", description: `Saved invoice from ${vendorName}.` });
      resetForm();
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    }
  };

  const handleSaveContract = async () => {
    if (!currentDoc) return;
    if (!contractForm.parties) {
      toast({ title: "Parties required", description: "Please enter the parties involved.", variant: "destructive" });
      return;
    }

    try {
      await createContract({
        document_id: currentDoc.id,
        parties: contractForm.parties,
        start_date: contractForm.startDate || new Date().toISOString().split("T")[0],
        end_date: contractForm.endDate || new Date().toISOString().split("T")[0],
        payment_terms: contractForm.paymentTerms || "N/A",
        summary_text: contractForm.summaryText,
        status: contractForm.status || "active",
      });

      await updateDocumentStatus(currentDoc.id, "saved");
      toast({ title: "Contract saved!", description: `Saved contract for ${contractForm.parties}.` });
      resetForm();
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    }
  };

  const handleCancel = async () => {
    if (currentDoc) {
      try {
        await deleteDocument(currentDoc.id, currentDoc.file_url);
      } catch (e) {
        console.error("Cleanup error:", e);
      }
    }
    toast({ title: "Upload cancelled", description: "File and data have been discarded." });
    resetForm();
  };

  const resetForm = () => {
    setFile(null);
    setShowInvoicePopup(false);
    setShowContractPopup(false);
    setCurrentDoc(null);
    setInvoiceForm({ invoiceNumber: "", invoiceDate: "", dueDate: "", totalAmount: "", taxAmount: "", vendor: "", newVendor: "", summaryText: "", items: [] });
    setContractForm({ parties: "", startDate: "", endDate: "", paymentTerms: "", summaryText: "", status: "active" });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Upload Document</h1>
        <p className="text-muted-foreground text-sm mt-1">Upload invoices, bills, receipts, or contracts for AI processing</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Upload className="h-4 w-4 text-muted-foreground" /> Upload File
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Select value={docType} onValueChange={(v) => setDocType(v as "invoice" | "contract")}>
                <SelectTrigger><SelectValue placeholder="Document type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="invoice">Invoice / Bill / Receipt</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                </SelectContent>
              </Select>

              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                  }`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input id="file-input" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                <FileUp className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium">Drop your file here or click to browse</p>
                <p className="text-xs text-muted-foreground mt-1">PDF, JPG, PNG up to 20MB</p>
              </div>

              {file && (
                <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-3">
                  <FileUp className="h-5 w-5 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => setFile(null)}><X className="h-4 w-4" /></Button>
                </div>
              )}

              <Button className="w-full gradient-primary text-primary-foreground" disabled={!file || processing} onClick={handleUpload}>
                {processing ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</>) : (<><Upload className="h-4 w-4 mr-2" />Upload & Extract</>)}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-lg">How It Works</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { step: "1", title: "Upload", desc: "Drop your PDF or image file" },
                { step: "2", title: "AI Processing", desc: "AI extracts all fields and converts amounts to INR" },
                { step: "3", title: "Review & Edit", desc: "Verify extracted data, select vendor manually" },
                { step: "4", title: "Save or Cancel", desc: "Save to database or discard everything cleanly" },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full gradient-primary text-xs font-bold text-primary-foreground">{item.step}</div>
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <InvoiceReviewDialog
        open={showInvoicePopup}
        onOpenChange={setShowInvoicePopup}
        formData={invoiceForm}
        setFormData={setInvoiceForm}
        vendors={vendors}
        onSave={handleSaveInvoice}
        onCancel={handleCancel}
      />

      <ContractReviewDialog
        open={showContractPopup}
        onOpenChange={setShowContractPopup}
        formData={contractForm}
        setFormData={setContractForm}
        onSave={handleSaveContract}
        onCancel={handleCancel}
      />
    </div>
  );
}
