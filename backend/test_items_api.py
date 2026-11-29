import os
import sys

# Ensure local connection
os.environ["DATABASE_URL"] = os.getenv(
    "DATABASE_URL", "postgresql+psycopg2://keep:keep@localhost:5432/keep"
)
os.environ["EXTENSION_TOKEN"] = "test-token-123"
os.environ["DEFAULT_USER_ID"] = "test-user"

from dotenv import load_dotenv
load_dotenv()

from fastapi.testclient import TestClient
from app.main import app

def test_items_and_chat_flow():
    with TestClient(app) as client:
        headers = {
            "x-extension-token": "test-token-123",
            "x-user-id": "test-user",
        }

        print("\n--- 1. Testing Auth Enforcement ---")
        bad_auth = client.get("/items", headers={"x-extension-token": "wrong-token"})
        assert bad_auth.status_code == 401, f"Expected 401, got {bad_auth.status_code}"
        print("✅ Auth rejected invalid token as expected (401)")

        print("\n--- 2. Testing Chat /keep Command ---")
        chat_keep_resp = client.post(
            "/chat",
            json={"message": "/keep https://github.com/facebook/react React frontend library"},
            headers=headers,
        )
        assert chat_keep_resp.status_code == 200, f"Chat keep failed: {chat_keep_resp.text}"
        chat_data = chat_keep_resp.json()
        assert chat_data["action"] == "keep"
        assert len(chat_data["sources"]) == 1
        item_id = chat_data["sources"][0]["id"]
        print(f"✅ Created item via chat: {item_id}")

        print("\n--- 3. Testing GET /items List & Search ---")
        list_resp = client.get("/items", headers=headers)
        assert list_resp.status_code == 200
        data = list_resp.json()
        assert data["total"] >= 1
        assert any(it["id"] == item_id for it in data["items"])
        print(f"✅ Listed items. Total items: {data['total']}")

        # Search test
        search_resp = client.get("/items?q=react", headers=headers)
        assert search_resp.status_code == 200
        search_data = search_resp.json()
        assert search_data["total"] >= 1
        print("✅ Search by query 'react' returned matching items.")

        print("\n--- 4. Testing GET /items/{id} ---")
        item_resp = client.get(f"/items/{item_id}", headers=headers)
        assert item_resp.status_code == 200
        assert item_resp.json()["id"] == item_id
        print("✅ Successfully retrieved single item.")

        print("\n--- 5. Testing PATCH /items/{id} ---")
        patch_payload = {
            "content": "React 19 frontend framework and state management",
            "auto_tags": ["react", "web", "frontend", "ui"],
        }
        patch_resp = client.patch(f"/items/{item_id}", json=patch_payload, headers=headers)
        assert patch_resp.status_code == 200
        patched = patch_resp.json()
        assert "React 19" in patched["content"]
        assert "react" in patched["auto_tags"]
        print("✅ Successfully updated item content and tags.")

        print("\n--- 6. Testing Chat /list Command ---")
        chat_list_resp = client.post("/chat", json={"message": "/list 5"}, headers=headers)
        assert chat_list_resp.status_code == 200
        chat_list_data = chat_list_resp.json()
        assert chat_list_data["action"] == "list"
        assert len(chat_list_data["sources"]) >= 1
        print(f"✅ Chat /list returned {len(chat_list_data['sources'])} items.")

        print("\n--- 7. Testing Chat /ai Natural Question ---")
        chat_ai_resp = client.post(
            "/chat",
            json={"message": "/ai what frontend library do I have saved?"},
            headers=headers,
        )
        assert chat_ai_resp.status_code == 200
        chat_ai_data = chat_ai_resp.json()
        assert chat_ai_data["action"] == "ai"
        assert chat_ai_data["reply"]
        print(f"✅ Chat /ai response: {chat_ai_data['reply'][:80]}...")

        print("\n--- 8. Testing DELETE /items/{id} ---")
        del_resp = client.delete(f"/items/{item_id}", headers=headers)
        assert del_resp.status_code == 200
        assert del_resp.json()["status"] == "deleted"
        print("✅ Successfully deleted item.")

        # Confirm 404
        get_deleted = client.get(f"/items/{item_id}", headers=headers)
        assert get_deleted.status_code == 404
        print("✅ Verified deleted item returns 404.")

        print("\n🎉 ALL BACKEND API TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_items_and_chat_flow()
