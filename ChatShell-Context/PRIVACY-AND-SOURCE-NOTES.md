# Privacy and source notes

This is an independent initial ChatShell implementation informed by a review of the public Headroom project (ZM-BAD/headroom). No Headroom source files are copied into this initial prototype.

The Headroom repository declares Apache License 2.0. If later work copies or adapts Headroom source, preserve applicable copyright and license notices, include the Apache-2.0 license text and any upstream NOTICE file, mark modified files, and document the changes. Re-check the upstream repository's current license/NOTICE before redistribution. This project does not claim ownership of upstream code.

## Data flow
ChatGPT page -> same-origin session endpoint -> same-origin conversation history endpoint -> in-memory parser -> numeric token aggregates -> extension runtime message -> side panel.

The access token is read from the authenticated ChatGPT session response and used only in the Authorization header for the same-origin history request. This prototype does not intentionally log, persist, or transmit the token or conversation text.

## Permissions
- `storage`: save the user-selected numeric context limit.
- `sidePanel`: display the native Chrome side panel.
- `https://chatgpt.com/*`: run the content script and access ChatGPT's same-origin session/history endpoints.

No cookies permission, all-sites access, browsing-history permission, native messaging, analytics, telemetry, external API, or cloud sync is requested.

## Important caveat
Because this extension runs on ChatGPT pages and reads the conversation history endpoint, its code has access to conversation text while parsing. The privacy guarantee is that this initial prototype processes that text transiently and forwards only numeric aggregates to its own extension UI; it is not that the extension cannot read the text.
