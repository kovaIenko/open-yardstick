---
name: demo
description: Use when the user wants to open the Open Yardstick browser demo on their own computer (bring your own OpenRouter key, paste a conversation, see each judgement with its quote).
---

# Open Yardstick: run the browser demo locally

Release v0.1 (draft).

The plugin root is two folders above the base directory of this skill. Call it `ROOT`. The demo is the static folder `ROOT/demo`. It needs no build and no server code.

1. Start a local web server in the background, on the first free port from 8000:

   ```bash
   python3 -m http.server 8000 --bind 127.0.0.1 --directory "ROOT/demo"
   ```

2. Tell the user to open `http://127.0.0.1:8000`. If you have a browser tool, open it for them.
3. Tell the user three things:
   - They paste their own OpenRouter API key into the page. The page sends it only to openrouter.ai.
   - The language switch (UA / EN) is at the top.
   - The demo is a baseline. It is not the SoftTrainer engine, and nobody has validated it.
4. When the user is done, stop the server.

The same demo is online at https://kovaienko.github.io/open-yardstick/demo/.
