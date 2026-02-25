from supabase import create_client, Client
from config import get_settings


def get_supabase() -> Client:
    """Get a Supabase client using the anon key."""
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_anon_key)


def get_supabase_with_token(access_token: str) -> Client:
    """Get a Supabase client authenticated with a user's JWT access token.
    This ensures RLS policies are enforced for the specific user."""
    settings = get_settings()
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    # Authenticate database queries
    client.postgrest.auth(access_token)
    # Authenticate storage requests
    client.storage._client.headers["Authorization"] = f"Bearer {access_token}"
    return client
