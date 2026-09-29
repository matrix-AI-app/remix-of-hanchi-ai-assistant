# Architecture decisions
- Keep user-facing chat in the existing Supabase Edge Function and stream Responses SSE in the existing chat wire format, because the client already persists messages and consumes those events.
- Keep user-generated image requests on the existing image Edge Function, because it centralizes provider errors and image size validation.
- Search is performed server-side and cited results are explicitly labeled as search leads, because a search title does not verify page contents.
- Keep the video studio as a client-side camera-motion preview and storyboard composer until a real video provider is connected, because a simulated preview must never be presented as generated footage.
- Recover stale lazy-loaded pages with one session-scoped reload, because deployment chunk hashes can change while a tab is open.
- Keep the app in an OLED-dark, Pixel-native visual system with semantic tokens, because the primary experience is a mobile chat product and light cards break immersion.
- Treat generated long-form answers as editable document artifacts and process uploaded text/PDF/DOCX through the existing media function, because users need usable outputs rather than chat-only text.
