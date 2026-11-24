import httpx
import time

BASE_URL = "http://localhost:3005"
HEADERS = {
    "x-extension-token": "replace_with_extension_token",
    "x-user-id": "bottlerekt",
}

def main():
    print("Connecting to live API at", BASE_URL)
    
    # 1. Health check
    res = httpx.get(f"{BASE_URL}/health")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    print("✅ /health passed:", res.json())

    # 2. Auth rejection test
    bad_res = httpx.get(f"{BASE_URL}/items", headers={"x-extension-token": "bad_token"})
    assert bad_res.status_code == 401, f"Expected 401, got {bad_res.status_code}"
    print("✅ 401 Unauthorized correctly returned for invalid token.")

    # 3. Create a note via /chat with /keep
    chat_payload = {"message": "/keep https://react.dev The React library for web and native user interfaces"}
    chat_res = httpx.post(f"{BASE_URL}/chat", json=chat_payload, headers=HEADERS)
    assert chat_res.status_code == 200, f"Chat /keep failed: {chat_res.text}"
    chat_data = chat_res.json()
    assert chat_data["action"] == "keep"
    assert len(chat_data["sources"]) == 1
    item_id = chat_data["sources"][0]["id"]
    print(f"✅ Created item via /chat (/keep command): {item_id}")

    # 4. GET /items list & verify created item
    items_res = httpx.get(f"{BASE_URL}/items", headers=HEADERS)
    assert items_res.status_code == 200, f"List failed: {items_res.text}"
    items_data = items_res.json()
    assert items_data["total"] >= 1
    assert any(it["id"] == item_id for it in items_data["items"])
    print(f"✅ GET /items successfully retrieved {items_data['total']} total items.")

    # 5. Search filtering
    search_res = httpx.get(f"{BASE_URL}/items?q=react.dev", headers=HEADERS)
    assert search_res.status_code == 200
    search_data = search_res.json()
    assert search_data["total"] >= 1
    print(f"✅ Search with query 'react.dev' matched {search_data['total']} items.")

    # 6. GET /items/{id}
    single_res = httpx.get(f"{BASE_URL}/items/{item_id}", headers=HEADERS)
    assert single_res.status_code == 200
    single_data = single_res.json()
    assert single_data["id"] == item_id
    assert single_data["content_type"] in ("link", "note")
    print("✅ GET /items/{id} returned complete item details.")

    # 7. PATCH /items/{id}
    patch_payload = {
        "content": "Updated: The official React 19 documentation and tutorial",
        "auto_tags": ["react", "javascript", "frontend", "webdev"],
        "kind": "link"
    }
    patch_res = httpx.patch(f"{BASE_URL}/items/{item_id}", json=patch_payload, headers=HEADERS)
    assert patch_res.status_code == 200, f"Patch failed: {patch_res.text}"
    patched_data = patch_res.json()
    assert "React 19" in patched_data["content"]
    assert "react" in patched_data["auto_tags"]
    print("✅ PATCH /items/{id} updated content, kind, and tags.")

    # 8. Test /chat /list command
    list_cmd_res = httpx.post(f"{BASE_URL}/chat", json={"message": "/list 5"}, headers=HEADERS)
    assert list_cmd_res.status_code == 200
    list_cmd_data = list_cmd_res.json()
    assert list_cmd_data["action"] == "list"
    assert len(list_cmd_data["sources"]) >= 1
    print("✅ /chat with /list command successfully returned recent items.")

    # 9. Test /chat /ai natural question
    ai_cmd_res = httpx.post(f"{BASE_URL}/chat", json={"message": "/ai what UI library did I save?"}, headers=HEADERS, timeout=30.0)
    assert ai_cmd_res.status_code == 200
    ai_cmd_data = ai_cmd_res.json()
    assert ai_cmd_data["action"] == "ai"
    assert ai_cmd_data["reply"]
    print("✅ /chat with /ai query returned AI synthesis:", ai_cmd_data["reply"][:80])

    # 10. DELETE /items/{id}
    del_res = httpx.delete(f"{BASE_URL}/items/{item_id}", headers=HEADERS)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "deleted"
    print("✅ DELETE /items/{id} successfully deleted the item.")

    # Verify 404
    get_404_res = httpx.get(f"{BASE_URL}/items/{item_id}", headers=HEADERS)
    assert get_404_res.status_code == 404
    print("✅ Verified deleted item returns 404 Not Found.")

    print("\n🎉 ALL LIVE BACKEND ENDPOINT TESTS PASSED WITH 100% SUCCESS!")

if __name__ == "__main__":
    main()
