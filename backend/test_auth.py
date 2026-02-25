import asyncio
from supabase import create_client, ClientOptions
from config import get_settings

def test_options():
    settings = get_settings()
    options = ClientOptions(headers={"Authorization": "Bearer test-token"})
    client = create_client(settings.supabase_url, settings.supabase_anon_key, options=options)
    print("Storage headers:", client.storage._client.headers)

if __name__ == "__main__":
    test_options()
