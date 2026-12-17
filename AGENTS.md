<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Imported app (meeting transcription prompt builder)
- Imported from GitHub 8660278-del/meeting-transc (Next.js); only the browser-side prompt builder was ported, because the main screen never called the old S3/DynamoDB/YandexGPT server routes.
- Prompt text and template logic live in src/lib/protocol-prompt.ts; app UI in src/components/app/.
- Theme is a `dark` class on <html> stored in localStorage, set before paint by an inline script in __root.tsx, so no theme library is needed.
- Phone installation uses a static manifest and local icons only, without a service worker or offline cache, to keep previews fresh. Browser installation events and iOS hints are handled in InstallButton.
- Notes workflow from Meeting Mind Protocol Maker lives in src/components/app/notes/ and src/lib/notes-*.ts; keep its two-stage prompt independent of the audio prompt. Both source panels stay mounted and the selected source is URL state so switching preserves in-progress input.
