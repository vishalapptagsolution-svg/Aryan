"""DocuFlow-AI Python Backend — FastAPI entry point.

Replaces:
  - Direct Supabase SDK calls from the React frontend
  - Supabase Deno Edge Function (extract-document)

All endpoints are prefixed with /api and accept a Bearer JWT token
in the Authorization header (the same token Supabase Auth issues).
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import vendors, documents, invoices, contracts, dashboard, analytics, extraction

app = FastAPI(
    title="DocuFlow-AI Backend",
    version="1.0.0",
)

# CORS — allow the Vite dev server and any deployed frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://127.0.0.1:8080", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(vendors.router)
app.include_router(documents.router)
app.include_router(invoices.router)
app.include_router(contracts.router)
app.include_router(dashboard.router)
app.include_router(analytics.router)
app.include_router(extraction.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "docuflow-ai-backend"}
