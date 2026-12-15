# Skill Market and Publishing

The skill market is where you discover, install, and share skills. You can browse SkillHub or custom markets configured by your organization, inspect an installation package, create an anonymous publisher identity, and manage your own publications.

## What you can do

- Switch sources, search skills, and browse recommended, trending, popular, and latest rankings.
- Inspect details and installation previews before installing.
- Create or rename a publisher alias and securely back up or import the identity.
- Review status, publish updates, soft-delete, and restore under **My publications**.
- Upload skills from the Library and perform controlled conversion when non-JS scripts are present.

## Choose a source and browse

Open **Console → Skills → Skill Market**. The source selector lists currently configured and available markets. SkillHub is a read-only public source; multiple custom sources may exist depending on your system.

![Source selection, search, and skill cards in the market](/docs-assets/skill-market/en/S-market-01-sources.png)

The source determines current cards, search results, and available actions. Switching clears old-source cards immediately, and late responses cannot write into the new source.

![Market search, rankings, and content from the current source](/docs-assets/skill-market/en/S-market-02-browse.png)

An empty query shows rankings rather than sending an empty search. Failure in one ranking does not erase successful sections.

Continuous searches clear stale results even when slugs repeat, and results are paginated. A newly published custom-market skill becomes visible after revisiting the page instead of being hidden by SkillHub's old empty-ranking cache.

## Inspect details and install

Select a card to review its name, description, owner, and source. **Install** opens the shared installation preview, which checks the file list, signature/integrity, and unsigned-skill policy. Nothing enters the Library before confirmation, and confirming does not download a different set of bytes.

![Skill details with current source and owner information](/docs-assets/skill-market/en/S-market-03-detail.png)

Details help decide whether the skill is the right one; archive checks verify that the downloaded content is the same content you reviewed.

![Market installation preview with files, integrity, and unsigned-skill acknowledgement](/docs-assets/skill-market/en/S-market-04-install-preview.png)

When an expected digest is present, it must match the actual SHA-256. Changed content stops installation rather than silently installing new bytes.

After installation, verify its source and state in [Skill Management](#/docs/console-skills). Packages containing scripts that browsers cannot execute directly may also enter the conversion flow described below.

## Create a publisher alias

To publish to a custom market, open **My publications**. On first use, My alias is empty:

1. Enter a nonempty alias and click **Create alias**.
2. This browser generates a cryptographically secure random identity and registers it with the current source.
3. Registration returns a unique publisher ID. Later, **Change alias** updates only the display name, not the identity.

![Alias creation and the current identity under My publications](/docs-assets/skill-market/en/S-market-05-alias.png)

An alias is neither real-world identity verification nor an account password. A lost identity cannot be reclaimed from the alias or an IP address alone.

If the source reports an expired or invalid identity, the interface allows the local record to be cleared and recreated. A network error is not mistaken for identity loss. You can also import an existing backup.

## Back up and import an identity

After creating or importing an identity, **Export identity** becomes available. Export and import require a password of at least 10 characters and include a visibility toggle. The backup uses a PBKDF2 + AES-256-GCM envelope.

![The encrypted publisher-identity export or import dialog](/docs-assets/skill-market/en/S-market-06-identity-backup.png)

Keep identity backups separately. Matching aliases cannot restore a lost identity; without a backup, you can only create a new publisher identity.

Identities are isolated by normalized market origin. A web host can use IndexedDB, while the reference extension uses extension-managed storage. Identity secrets never appear in cards or publishing results.

## Manage My publications

**My publications** shows names, descriptions, states, and actions for the current identity and source. Internal `sha256-*` storage identifiers are not displayed. Pagination shows current/total pages; an empty result is `0 / 0` with both paging buttons disabled.

![My publications with status filtering, pagination, and available actions](/docs-assets/skill-market/en/S-market-07-my-publications.png)

An owner can modify only their own skills. Another owner's same-slug skill cannot be deleted, overwritten, or restored.

You can publish updates, soft-delete, and restore. Slug conflicts explain their ownership cause rather than replacing someone else's skill. Skill state remains bound to the current market source and identity.

## Upload from the Library

1. Open [Skill Management](#/docs/console-skills) → **Library**.
2. Choose **Upload to market** from the skill's row menu; it appears before **Export**.
3. If the current publishable source has no identity, guidance appears first. Confirming opens its **My publications** view and focuses the alias field.
4. With an identity present, the publish dialog opens. Review the display name, summary, file count, ZIP size, and SHA-256, select the target source, and submit.

![The publish dialog for uploading a Library skill to a selected market source](/docs-assets/skill-market/en/S-market-08-upload.png)

Content comes from the actual skill archive. `SKILL.md.version` is optional, and internal market identifiers are not presented as card versions.

After success, the dialog closes automatically. The current version does not retain an additional success banner or View market details link; use **My publications** on the corresponding source to verify. Duplicate submissions, content conflicts, and unavailable reasons remain explicit.

## Converting non-JS skills

When a market installation or local import contains Python, Shell, `.mjs`, `.cjs`, or other scripts, the system detects them and asks whether to convert them into browser-executable JS. A pack-set allows per-skill selection and mixed original/converted installation.

![Conversion review and per-script results for non-JS skills](/docs-assets/skill-market/en/S-market-09-conversion.png)

Every script and its portability are reviewed; a completely unconvertible result cannot be saved as a runnable version.

With consent, the original and converted versions are stored together. The original archive preserves its complete bytes, while the converted version becomes active by default. It neither retains nor fabricates the original publisher's signature. See [Governance and Review](#/docs/console-governance) for switching versions, exporting the original archive, unprotecting, and deleting.

## Search and pagination issues

Market searches are isolated by current source, and repeated slugs cannot leave old cards behind through stale React reuse. Search, rankings, and My publications all query the current source. Custom markets have their own pagination controls at the bottom right.

![Continuous market searches and bottom-right pagination](/docs-assets/skill-market/en/S-market-10-search-pagination.png)

When My publications is opened under a read-only source, the current version switches to a writable source or presents an explicit state instead of failing with a read-only error.

## When something goes wrong

- **A market is unavailable**: confirm the source is enabled, configured, and allowed by the current network. Public HTTPS, loopback HTTP, and enterprise-LAN HTTP sources remain subject to deployment allowlists and browser mixed-content rules.
- **Install is disabled**: inspect installation checks, unsigned policy, download integrity, and source state.
- **Upload is unavailable**: confirm the target source is writable, then create or import an identity for that source.
- **A publication cannot be found**: check the source, identity, and status filters, then page through results rather than relying on SkillHub's ranking cache.
- **An identity is invalid**: import its encrypted backup. Without one, clear the invalid local record and create a new identity.
- **Conversion fails**: review the scripts and dependencies that cannot be ported, preserve the original package, and do not treat the failed result as browser-executable.
