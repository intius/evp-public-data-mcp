# EVP Public Data MCP

<!-- mcp-name: io.github.intius/evp-public-data-mcp -->

[![EVP Public Data MCP server](https://glama.ai/mcp/servers/intius/evp-public-data-mcp/badges/score.svg)](https://glama.ai/mcp/servers/intius/evp-public-data-mcp)

Thirty-one focused MCP tools connect AI assistants to **30 live public-data extractors** plus a discovery catalog (`list_public_data_extractors`). They cover government grants and tenders, federal spending, clinical trials, SEC EDGAR filings, UK/French/US registries, startup & marketplace ecosystems, prediction markets, tech jobs, and European/South African property & classifieds.

Every extraction tool returns structured JSON through a pay-per-result Apify Actor. New Apify accounts include **$5/month of free usage credit**, so evaluation calls can cost nothing. This server adds a safety layer: every call defaults to **10 records** and is hard-capped at **25 records**.

## Verified distribution

- Official MCP Registry name: `io.github.intius/evp-public-data-mcp` (`v0.2.0`)
- Registry verification: https://registry.modelcontextprotocol.io/v0/servers?search=evp-public-data-mcp
- One-click MCPB desktop extension release: https://github.com/intius/evp-public-data-mcp/releases/tag/v0.2.0
- MCPB SHA-256: `a0ece5e9eba4ffdc50ae155c16e4e27da77dc3cab93401bbeb762ecdfc3d2737`
- Docker image (GHCR): `ghcr.io/intius/evp-public-data-mcp:0.2.0`
- MCPLayer listing: https://mcplayer.ai/servers/io-github-intius-evp-public-data-mcp

## Available tools (31 total)

### Government, Healthcare & Company Registries
| Tool | Data source | Example use |
|---|---|---|
| `grants_gov` | Grants.gov | Find newly posted federal grant opportunities |
| `usaspending` | USAspending | Research federal contracts, grants & recipients |
| `uk_public_tenders` | UK Find a Tender (OCDS) | Track UK public procurement tenders & awards |
| `clinicaltrials_gov` | ClinicalTrials.gov | Search recruiting clinical trials by condition & phase |
| `sec_edgar_filings` | SEC EDGAR | Retrieve 10-K, 10-Q, 8-K, Form D & 13F filings |
| `companies_house_uk` | UK Companies House | Look up UK corporate status, addresses & SIC codes |
| `fr_entreprises` | French SIRENE (`api.gouv.fr`) | Search French companies, NAF codes & directors |
| `npi_registry` | US CMS NPPES | Look up US healthcare providers, NPIs & state licenses |

### Startups, SaaS & Developer Ecosystems
| Tool | Data source | Example use |
|---|---|---|
| `yc_companies` | Y Combinator | Search YC batches, founders, public contacts & hiring |
| `shopify_app_store_leads` | Shopify App Store | Find Shopify apps, developer names & support contacts |
| `wordpress_plugin_directory` | WordPress.org Plugins | Compare plugin installs, versions & authors |
| `zapier_app_directory` | Zapier Apps | Map SaaS integrations & categories |
| `atlassian_marketplace` | Atlassian Marketplace | Compare Jira/Confluence apps, installs & hosting |
| `vscode_marketplace` | VS Code Marketplace | Track extension installs, ratings & publishers |
| `product_hunt_launches_leads` | Product Hunt | Pull recent launches, makers & domains |
| `substack_publications_leads` | Substack | Research publications, authors & sponsorship signals |
| `apple_podcasts_charts` | Apple Podcasts | Monitor charts & parse public RSS feed URLs |
| `steam_game_intel` | Steam + SteamSpy | Pull owner estimates, player counts & reviews |
| `prediction_markets_intel` | Polymarket & Kalshi | Monitor live market probabilities, volume & spreads |

### Jobs, Property & Classifieds
| Tool | Data source | Example use |
|---|---|---|
| `ats_jobs_aggregator` | Greenhouse, Ashby, Lever | Aggregate live tech jobs across 400+ ATS boards |
| `remoteok_jobs` | RemoteOK | Search remote tech roles, tags & salary ranges |
| `hn_whoishiring` | Hacker News Who is Hiring | Search structured startup hiring posts & remote roles |
| `arbeitnow_jobs` | Arbeitnow | Find EU/remote roles with visa sponsorship flags |
| `olx_pl` | OLX.pl | Extract Polish classifieds prices & locations |
| `otodom_pl` | Otodom.pl | Search Polish residential/commercial property listings |
| `subito_it` | Subito.it | Search Italian marketplace & vehicle/property ads |
| `willhaben_at` | Willhaben.at | Search Austrian property, auto & classifieds listings |
| `blocket_se` | Blocket.se | Search Swedish classifieds & vehicle listings |
| `onthemarket_uk` | OnTheMarket | Search UK homes for sale & rent |
| `property24_za` | Property24 | Search South African property sale & rental ads |
| `list_public_data_extractors` | Catalog | Discover all 30 extractors & documentation URLs |

## Hosted streamable HTTP endpoint

The hosted Apify MCP endpoint exposes all **30** `evpp/*` Actor tools plus Apify run and dataset helpers:

```text
https://mcp.apify.com/?tools=evpp/wordpress-plugin-directory,evpp/zapier-app-directory,evpp/atlassian-marketplace,evpp/vscode-marketplace,evpp/apple-podcasts-charts,evpp/steam-game-intel,evpp/grants-gov,evpp/usaspending,evpp/clinicaltrials-gov,evpp/sec-edgar-filings,evpp/yc-companies,evpp/ats-jobs-aggregator,evpp/prediction-markets-intel,evpp/shopify-app-store-leads,evpp/substack-publications-leads,evpp/companies-house-uk,evpp/product-hunt-launches-leads,evpp/olx-pl,evpp/remoteok-jobs,evpp/uk-public-tenders,evpp/subito-it,evpp/hn-whoishiring,evpp/otodom-pl,evpp/willhaben-at,evpp/fr-entreprises,evpp/npi-registry,evpp/onthemarket-uk,evpp/arbeitnow-jobs,evpp/blocket-se,evpp/property24-za
```

Use Apify OAuth when the client supports it, or send:

```text
Authorization: Bearer YOUR_APIFY_TOKEN
```

## Install and run

### 1. Claude Desktop Extension (`.mcpb`)

Download `evp-public-data-mcp.mcpb` from the [v0.2.0 release](https://github.com/intius/evp-public-data-mcp/releases/tag/v0.2.0), open it with Claude Desktop, click **Install**, and enter your Apify API token.

Verify file SHA-256:

```text
a0ece5e9eba4ffdc50ae155c16e4e27da77dc3cab93401bbeb762ecdfc3d2737
```

### 2. Run directly from GitHub (`npx`)

```bash
APIFY_TOKEN=your_token npx -y github:intius/evp-public-data-mcp#v0.2.0
```

PowerShell:

```powershell
$env:APIFY_TOKEN="your_token"
npx -y github:intius/evp-public-data-mcp#v0.2.0
```

### 3. Run with Docker (GHCR)

```bash
docker run --rm -i -e APIFY_TOKEN=your_token ghcr.io/intius/evp-public-data-mcp:0.2.0
```

### 4. MCP client JSON (`Claude Desktop`, `Cursor`, `VS Code`, `Windsurf`)

```json
{
  "mcpServers": {
    "evp-public-data": {
      "command": "npx",
      "args": ["-y", "github:intius/evp-public-data-mcp#v0.2.0"],
      "env": {
        "APIFY_TOKEN": "your_token"
      }
    }
  }
}
```

## Cost controls

- Each tool defaults to 10 items and hard-caps calls at 25 items.
- Runs only execute synchronously when a tool is explicitly called.

## Documentation and source data

Full per-Actor schemas, sample CSVs, Python/Node snippets, and n8n workflow templates:

https://intius.github.io/evp-labs-data-extractors/

## Privacy and security

- Privacy policy: [PRIVACY.md](PRIVACY.md) and https://intius.github.io/evp-labs-data-extractors/privacy/
- Security policy: [SECURITY.md](SECURITY.md)
- Support: https://github.com/intius/evp-public-data-mcp/issues

## License

MIT
