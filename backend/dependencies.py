"""FastAPI dependency for extracting the user's JWT access token from the
Authorization header and returning an authenticated Supabase client."""

from fastapi import Request, HTTPException
from supabase_client import get_supabase_with_token


def get_token(request: Request) -> str:
    """Extract Bearer token from the Authorization header."""
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    return auth_header[7:]


def get_authenticated_client(request: Request):
    """Return a Supabase client authenticated with the user's JWT."""
    token = get_token(request)
    return get_supabase_with_token(token)
