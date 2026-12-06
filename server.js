#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const API_BASE = 'https://api.apify.com/v2';
const DOCS_BASE = 'https://intius.github.io/evp-labs-data-extractors/actors';
const MAX_ITEMS_CAP = 25;

const token = process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN;

const extractorOutputSchema = {
  actor: z.string().describe('Canonical Apify Actor identifier that produced the records'),
  documentation: z.string().describe('Human-readable documentation and sample output URL'),
  input: z.record(z.string(), z.any()).describe('Exact Actor input after defaults and cost caps were applied'),
  itemCount: z.number().int().describe('Number of dataset records returned in this response'),
  items: z.array(z.record(z.string(), z.any())).describe('Flat public data records with source-specific fields and source URLs'),
};

const extractorAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
};

const EXTRACTORS = {
  wordpress_plugin_directory: {
    actor: 'wordpress-plugin-directory',
    title: 'WordPress plugin directory search',
    description: 'Search public WordPress plugin listings and return plugin names, slugs, versions, authors, ratings, and links.',
    inputSchema: {
      searchTerm: z.string().describe('Plugin search keyword, for example seo, security, forms, or cache'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, capped at 25'),
    },
    buildInput: ({ searchTerm, maxItems }) => ({ searchTerm, maxItems }),
  },
  zapier_app_directory: {
    actor: 'zapier-app-directory',
    title: 'Zapier app directory search',
    description: 'Collect public Zapier app directory entries for SaaS ecosystem and integration research.',
    inputSchema: {
      category: z.string().optional().describe('Zapier category slug, for example sales-crm'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ category, maxItems }) => ({ category, maxItems }),
  },
  atlassian_marketplace: {
    actor: 'atlassian-marketplace',
    title: 'Atlassian Marketplace search',
    description: 'Search public Atlassian Marketplace apps with vendor, pricing, hosting, rating, and install metadata.',
    inputSchema: {
      searchQuery: z.string().describe('Marketplace search query'),
      hosting: z.enum(['cloud', 'datacenter', 'server', 'any']).optional().describe('Deployment hosting type to filter. Use any when hosting does not matter.'),
      includeDetails: z.boolean().optional().describe('Whether to enrich each result with detail-page metadata. Disable for faster, cheaper runs.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ searchQuery, hosting, includeDetails, maxItems }) => ({ searchQuery, hosting, includeDetails, maxItems }),
  },
  vscode_marketplace: {
    actor: 'vscode-marketplace',
    title: 'VS Code Marketplace search',
    description: 'Search public VS Code extensions with publisher, installs, ratings, versions, and marketplace links.',
    inputSchema: {
      searchTerm: z.string().describe('Extension search term'),
      sortBy: z.enum(['installs', 'rating', 'updated', 'relevance']).optional().describe('Result ordering. Use installs for market adoption or updated for recently maintained extensions.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ searchTerm, sortBy, maxItems }) => ({ searchTerm, sortBy, maxItems }),
  },
  apple_podcasts_charts: {
    actor: 'apple-podcasts-charts',
    title: 'Apple Podcasts chart lookup',
    description: 'Read public Apple Podcasts chart entries by country and genre, including feed URLs where available.',
    inputSchema: {
      country: z.string().length(2).optional().describe('Two letter country code, for example us'),
      genreId: z.string().optional().describe('Apple genre identifier'),
      includeFeedUrl: z.boolean().optional().describe('Whether to resolve public RSS feed URLs for chart entries. Disable for faster, cheaper runs.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ country, genreId, includeFeedUrl, maxItems }) => ({ country, chart: 'top', genreId, includeFeedUrl, maxItems }),
  },
  steam_game_intel: {
    actor: 'steam-game-intel',
    title: 'Steam game intelligence',
    description: 'Collect public Steam chart and game metadata with review and player-count enrichment.',
    inputSchema: {
      topList: z.enum(['top100in2weeks', 'top100forever', 'top100owned']).optional().describe('Steam chart to read: recent player leaders, all-time player leaders, or ownership leaders.'),
      includeSteamSpy: z.boolean().optional().describe('Whether to enrich results with public SteamSpy estimates. Disable for faster, cheaper runs.'),
      includeReviews: z.boolean().optional().describe('Whether to enrich results with review summary metadata. Disable for faster, cheaper runs.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ topList, includeSteamSpy, includeReviews, maxItems }) => ({ topList, includeSteamSpy, includeReviews, maxItems }),
  },
  grants_gov: {
    actor: 'grants-gov',
    title: 'Grants.gov opportunity search',
    description: 'Search public United States federal grant opportunities with agency, deadline, award, eligibility, and source links.',
    inputSchema: {
      keyword: z.string().optional().describe('Keyword such as infrastructure, SBIR, rural health, or education'),
      includeDetails: z.boolean().optional().describe('Whether to fetch award amounts, eligibility text, and full opportunity details. Disable for faster, cheaper runs.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ keyword, includeDetails, maxItems }) => ({ keyword, oppStatuses: ['posted'], includeDetails, maxItems }),
  },
  usaspending: {
    actor: 'usaspending',
    title: 'USAspending award search',
    description: 'Search public United States federal contract and assistance awards with agency, recipient, amount, and date fields.',
    inputSchema: {
      agency: z.string().optional().describe('Awarding agency name'),
      awardTypes: z.string().optional().describe('Comma separated award types, for example contracts'),
      minAmount: z.number().min(0).optional(),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ agency, awardTypes, minAmount, maxItems }) => ({ agency, awardTypes, minAmount, sortBy: 'amount', includeDetails: true, maxItems }),
  },
  clinicaltrials_gov: {
    actor: 'clinicaltrials-gov',
    title: 'ClinicalTrials.gov study search',
    description: 'Search public clinical trial records by condition, recruitment status, and country.',
    inputSchema: {
      condition: z.string().describe('Condition or disease, for example lung cancer'),
      status: z.string().optional().describe('Recruitment status such as RECRUITING'),
      country: z.string().optional().describe('Country filter, for example United States. Omit to search globally.'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ condition, status, country, maxItems }) => ({ condition, status, country, maxItems }),
  },
  sec_edgar_filings: {
    actor: 'sec-edgar-filings',
    title: 'SEC EDGAR filing search',
    description: 'Collect public SEC EDGAR company filings by ticker, form types, and start date.',
    inputSchema: {
      ticker: z.string().describe('Public company ticker, for example AAPL'),
      forms: z.string().optional().describe('Comma separated forms, for example 10-K,10-Q,8-K'),
      startDate: z.string().optional().describe('ISO start date, for example 2025-01-01'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25. Lower values reduce cost and response time.'),
    },
    buildInput: ({ ticker, forms, startDate, maxItems }) => ({ ticker, forms, startDate, maxItems }),
  },
  yc_companies: {
    actor: 'yc-companies',
    title: 'Y Combinator companies search',
    description: 'Search Y Combinator startups with batch, industry, founder profiles, public contact emails, and hiring signals.',
    inputSchema: {
      query: z.string().optional().describe('Search keyword, company name, or domain'),
      batch: z.string().optional().describe('YC batch code, for example W27, F26, or S24'),
      industry: z.string().optional().describe('Industry tag such as B2B or AI'),
      enrichContacts: z.boolean().optional().describe('Whether to look up public contact emails from company sites'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, batch, industry, enrichContacts, maxItems }) => ({ query, batch, industry, enrichContacts, maxItems }),
  },
  ats_jobs_aggregator: {
    actor: 'ats-jobs-aggregator',
    title: 'Multi-ATS tech jobs search',
    description: 'Aggregate tech job postings across Greenhouse, Ashby, and Lever boards with salary, remote, and department filters.',
    inputSchema: {
      query: z.string().optional().describe('Job title or keyword, for example typescript or engineer'),
      location: z.string().optional().describe('City, region, or country filter'),
      remoteOnly: z.boolean().optional().describe('Return remote jobs only'),
      ats: z.enum(['any', 'greenhouse', 'ashby', 'lever']).optional().describe('ATS platform filter'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, location, remoteOnly, ats, maxItems }) => ({ query, location, remoteOnly, ats, maxItems }),
  },
  prediction_markets_intel: {
    actor: 'prediction-markets-intel',
    title: 'Polymarket & Kalshi prediction markets',
    description: 'Fetch live prediction market probabilities, odds, volume, liquidity, spreads, and closing dates from Polymarket and Kalshi.',
    inputSchema: {
      platform: z.enum(['any', 'polymarket', 'kalshi']).optional().describe('Prediction market platform filter'),
      query: z.string().optional().describe('Market topic search keyword'),
      minVolumeUsd: z.number().min(0).optional().describe('Minimum market volume in USD'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ platform, query, minVolumeUsd, maxItems }) => ({ platform, query, minVolumeUsd, maxItems }),
  },
  shopify_app_store_leads: {
    actor: 'shopify-app-store-leads',
    title: 'Shopify App Store leads',
    description: 'Search Shopify App Store listings with developer names, support emails, pricing plans, ratings, and review counts.',
    inputSchema: {
      query: z.string().optional().describe('App search query, for example upsell or email'),
      category: z.string().optional().describe('Shopify app category slug'),
      enrichDetails: z.boolean().optional().describe('Fetch developer contact and pricing details per app'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, category, enrichDetails, maxItems }) => ({ query, category, enrichDetails, maxItems }),
  },
  substack_publications_leads: {
    actor: 'substack-publications-leads',
    title: 'Substack publications search',
    description: 'Search Substack publications and leaderboards with author names, subscriber tiers, custom domains, and sponsorship signals.',
    inputSchema: {
      query: z.string().optional().describe('Topic or publication search keyword'),
      categoryId: z.string().optional().describe('Substack leaderboard category ID'),
      paidOnly: z.boolean().optional().describe('Filter to paid newsletters only'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, categoryId, paidOnly, maxItems }) => ({ query, categoryId, paidOnly, maxItems }),
  },
  companies_house_uk: {
    actor: 'companies-house-uk',
    title: 'UK Companies House search',
    description: 'Search official UK Companies House registry entries with company numbers, status, incorporation dates, addresses, and SIC codes.',
    inputSchema: {
      query: z.string().describe('Company name or search term'),
      activeOnly: z.boolean().optional().describe('Restrict to active companies only'),
      enrichProfiles: z.boolean().optional().describe('Fetch detailed company profile and SIC codes'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, activeOnly, enrichProfiles, maxItems }) => ({ query, activeOnly, enrichProfiles, maxItems }),
  },
  product_hunt_launches_leads: {
    actor: 'product-hunt-launches-leads',
    title: 'Product Hunt launches search',
    description: 'Fetch recent Product Hunt launches with maker metadata, resolved product domains, contact emails, and social links.',
    inputSchema: {
      query: z.string().optional().describe('Product keyword filter'),
      enrichWebsites: z.boolean().optional().describe('Enrich product websites for public contact info'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, enrichWebsites, maxItems }) => ({ query, enrichWebsites, maxItems }),
  },
  olx_pl: {
    actor: 'olx-pl',
    title: 'OLX.pl Poland classifieds',
    description: 'Search Polish classifieds listings on OLX.pl with PLN prices, locations, categories, photos, and attributes.',
    inputSchema: {
      searchQuery: z.string().optional().describe('Search keyword in Polish or English'),
      category: z.string().optional().describe('OLX category path or slug'),
      minPrice: z.number().int().optional().describe('Minimum price in PLN'),
      maxPrice: z.number().int().optional().describe('Maximum price in PLN'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchQuery, category, minPrice, maxPrice, maxItems }) => ({ searchQuery, category, minPrice, maxPrice, maxItems }),
  },
  remoteok_jobs: {
    actor: 'remoteok-jobs',
    title: 'RemoteOK jobs search',
    description: 'Search remote tech job postings from RemoteOK with companies, tags, salary ranges, locations, and apply links.',
    inputSchema: {
      searchTerm: z.string().optional().describe('Role or keyword filter'),
      tag: z.string().optional().describe('Skill or category tag such as react or devops'),
      minSalary: z.number().int().optional().describe('Minimum annual salary USD'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchTerm, tag, minSalary, maxItems }) => ({ searchTerm, tag, minSalary, maxItems }),
  },
  uk_public_tenders: {
    actor: 'uk-public-tenders',
    title: 'UK public tenders search',
    description: 'Search UK government procurement notices and contract awards from the official Find a Tender OCDS API.',
    inputSchema: {
      keyword: z.string().optional().describe('Tender keyword filter'),
      updatedSince: z.string().optional().describe('ISO date filter, for example 2026-10-01'),
      noticeTypes: z.enum(['any', 'tender', 'award', 'planning']).optional().describe('Notice stage filter'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ keyword, updatedSince, noticeTypes, maxItems }) => ({ keyword, updatedSince, noticeTypes, maxItems }),
  },
  subito_it: {
    actor: 'subito-it',
    title: 'Subito.it Italy classifieds',
    description: 'Search Italian classifieds on Subito.it with EUR prices, regions, seller details, and vehicle/property attributes.',
    inputSchema: {
      searchQuery: z.string().optional().describe('Search keyword in Italian'),
      category: z.string().optional().describe('Subito category slug'),
      minPrice: z.number().int().optional().describe('Minimum price in EUR'),
      maxPrice: z.number().int().optional().describe('Maximum price in EUR'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchQuery, category, minPrice, maxPrice, maxItems }) => ({ searchQuery, category, minPrice, maxPrice, maxItems }),
  },
  hn_whoishiring: {
    actor: 'hn-whoishiring',
    title: 'Hacker News Who is Hiring',
    description: 'Search structured job comments from the monthly Ask HN Who is Hiring thread with company, role, remote flag, salary, and links.',
    inputSchema: {
      searchTerm: z.string().optional().describe('Role, tech stack, or company filter'),
      remoteOnly: z.boolean().optional().describe('Filter to remote roles only'),
      postedWithinDays: z.number().int().optional().describe('Only include threads/posts within N days'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchTerm, remoteOnly, postedWithinDays, maxItems }) => ({ searchTerm, remoteOnly, postedWithinDays, maxItems }),
  },
  otodom_pl: {
    actor: 'otodom-pl',
    title: 'Otodom.pl Poland real estate',
    description: 'Search Polish property sale and rental listings on Otodom.pl with prices, area, rooms, locations, and attributes.',
    inputSchema: {
      transaction: z.enum(['sprzedaz', 'wynajem']).optional().describe('sprzedaz (for sale) or wynajem (for rent)'),
      propertyType: z.enum(['mieszkanie', 'dom', 'dzialka', 'lokal']).optional().describe('Property category'),
      location: z.string().optional().describe('City or region slug, for example warszawa'),
      minPrice: z.number().int().optional().describe('Minimum price PLN'),
      maxPrice: z.number().int().optional().describe('Maximum price PLN'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ transaction, propertyType, location, minPrice, maxPrice, maxItems }) => ({ transaction, propertyType, location, minPrice, maxPrice, maxItems }),
  },
  willhaben_at: {
    actor: 'willhaben-at',
    title: 'Willhaben.at Austria classifieds',
    description: 'Search Austrian property, car, and marketplace ads on Willhaben.at with prices, locations, and attributes.',
    inputSchema: {
      section: z.enum(['immobilien', 'auto', 'kaufen-und-verkaufen']).optional().describe('Marketplace section'),
      searchQuery: z.string().optional().describe('Search keyword in German'),
      minPrice: z.number().int().optional().describe('Minimum price EUR'),
      maxPrice: z.number().int().optional().describe('Maximum price EUR'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ section, searchQuery, minPrice, maxPrice, maxItems }) => ({ section, searchQuery, minPrice, maxPrice, maxItems, proxyConfiguration: { useApifyProxy: true } }),
  },
  fr_entreprises: {
    actor: 'fr-entreprises',
    title: 'French companies (SIRENE) search',
    description: 'Search the official French SIRENE business registry (api.gouv.fr) for SIREN, SIRET, NAF codes, addresses, and directors.',
    inputSchema: {
      query: z.string().optional().describe('Company name search'),
      departement: z.string().optional().describe('French department code such as 75 or 69'),
      activitePrincipale: z.string().optional().describe('NAF/APE activity code such as 62.01Z'),
      etatAdministratif: z.enum(['any', 'A', 'C']).optional().describe('A=active, C=closed, any=both'),
      includeDirigeants: z.boolean().optional().describe('Include directors list'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ query, departement, activitePrincipale, etatAdministratif, includeDirigeants, maxItems }) => ({ query, departement, activitePrincipale, etatAdministratif, includeDirigeants, maxItems }),
  },
  npi_registry: {
    actor: 'npi-registry',
    title: 'US NPI healthcare providers',
    description: 'Search official CMS NPPES healthcare provider records for NPIs, specialties, licenses, addresses, and phones.',
    inputSchema: {
      organizationName: z.string().optional().describe('Organization or practice name'),
      taxonomy: z.string().optional().describe('Specialty or taxonomy keyword such as dentist or cardiology'),
      state: z.string().optional().describe('Two-letter US state abbreviation such as CA or NY'),
      city: z.string().optional().describe('City filter'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ organizationName, taxonomy, state, city, maxItems }) => ({ organizationName, taxonomy, state, city, maxItems }),
  },
  onthemarket_uk: {
    actor: 'onthemarket-uk',
    title: 'OnTheMarket UK property search',
    description: 'Search UK homes for sale or rent on OnTheMarket with prices, bedrooms, tenure, EPC, and agent details.',
    inputSchema: {
      mode: z.enum(['for-sale', 'to-rent']).optional().describe('Listing transaction type'),
      location: z.string().optional().describe('UK city or town slug, for example london or manchester'),
      minPrice: z.number().int().optional().describe('Minimum price GBP'),
      maxPrice: z.number().int().optional().describe('Maximum price GBP'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ mode, location, minPrice, maxPrice, maxItems }) => ({ mode, location, minPrice, maxPrice, maxItems }),
  },
  arbeitnow_jobs: {
    actor: 'arbeitnow-jobs',
    title: 'Arbeitnow EU & remote jobs',
    description: 'Search European and remote tech job listings on Arbeitnow including visa sponsorship and remote flags.',
    inputSchema: {
      searchTerm: z.string().optional().describe('Role or keyword filter'),
      remoteOnly: z.boolean().optional().describe('Return remote jobs only'),
      visaSponsorship: z.boolean().optional().describe('Filter to jobs mentioning visa sponsorship'),
      location: z.string().optional().describe('City or country filter'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchTerm, remoteOnly, visaSponsorship, location, maxItems }) => ({ searchTerm, remoteOnly, visaSponsorship, location, maxItems }),
  },
  blocket_se: {
    actor: 'blocket-se',
    title: 'Blocket.se Sweden classifieds',
    description: 'Search Swedish classifieds on Blocket.se across cars, boats, electronics, and furniture with prices, locations, and attributes.',
    inputSchema: {
      searchQuery: z.string().optional().describe('Search keyword in Swedish'),
      category: z.enum(['all', 'bilar', 'mc', 'batar', 'husbilar', 'elektronik', 'mobler', 'fritid', 'sport', 'klader', 'barn', 'bygg', 'djur', 'konst', 'fordonstillbehor', 'affarsverksamhet']).optional().describe('Blocket category slug'),
      minPrice: z.number().int().optional().describe('Minimum price SEK'),
      maxPrice: z.number().int().optional().describe('Maximum price SEK'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ searchQuery, category, minPrice, maxPrice, maxItems }) => ({ searchQuery, category, minPrice, maxPrice, maxItems }),
  },
  property24_za: {
    actor: 'property24-za',
    title: 'Property24 South Africa real estate',
    description: 'Search South African residential properties for sale or rent on Property24 with prices, bedrooms, areas, and agent details.',
    inputSchema: {
      mode: z.enum(['for-sale', 'to-rent']).optional().describe('Listing transaction type'),
      location: z.string().optional().describe('South African city or suburb, for example cape-town or sandton'),
      minPrice: z.number().int().optional().describe('Minimum price ZAR'),
      maxPrice: z.number().int().optional().describe('Maximum price ZAR'),
      maxItems: z.number().int().min(1).max(MAX_ITEMS_CAP).optional().describe('Maximum records to return, 1 to 25'),
    },
    buildInput: ({ mode, location, minPrice, maxPrice, maxItems }) => ({ mode, location, minPrice, maxPrice, maxItems }),
  },
};

function cleanInput(input) {
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && value !== null && value !== ''));
}

async function runExtractor(config, args) {
  if (!token) {
    return {
      isError: true,
      content: [{ type: 'text', text: 'APIFY_TOKEN is not configured. Create an Apify API token, set APIFY_TOKEN, and restart the MCP server.' }],
    };
  }

  const maxItems = Math.min(args.maxItems ?? 10, MAX_ITEMS_CAP);
  const input = cleanInput({ ...config.buildInput({ ...args, maxItems }), maxItems });
  const actorId = encodeURIComponent(`evpp~${config.actor}`);
  const url = `${API_BASE}/acts/${actorId}/run-sync-get-dataset-items?timeout=120&memory=512`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(input),
    });
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : [];
    } catch {
      data = null;
    }
    if (!response.ok) {
      const detail = data?.error?.message || data?.message || text.slice(0, 600);
      return { isError: true, content: [{ type: 'text', text: `Apify run failed with HTTP ${response.status}: ${detail}` }] };
    }
    const items = Array.isArray(data) ? data.slice(0, maxItems) : [];
    const payload = {
      actor: `evpp/${config.actor}`,
      documentation: `${DOCS_BASE}/${config.actor}/`,
      input,
      itemCount: items.length,
      items,
    };
    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  } catch (error) {
    return { isError: true, content: [{ type: 'text', text: `Apify request failed: ${error.message}` }] };
  }
}

const server = new McpServer({
  name: 'evp-public-data-mcp',
  version: '0.2.0',
});

server.registerTool(
  'list_public_data_extractors',
  {
    title: 'List public data extractors',
    description: 'List the curated public data extractor tools available in this MCP server, with documentation links.',
    inputSchema: {},
  },
  async () => {
    const extractors = Object.entries(EXTRACTORS).map(([tool, config]) => ({
      tool,
      actor: `evpp/${config.actor}`,
      title: config.title,
      description: config.description,
      documentation: `${DOCS_BASE}/${config.actor}/`,
    }));
    const payload = { extractors };
    return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }], structuredContent: payload };
  },
);

for (const [toolName, config] of Object.entries(EXTRACTORS)) {
  server.registerTool(
    toolName,
    {
      title: config.title,
      description: `${config.description} Use this tool when you need current structured public records from this source. It runs synchronously, returns up to 25 flat JSON records with source links, and does not mutate the source. Results are capped at 25 records per call to control cost.`,
      inputSchema: config.inputSchema,
      outputSchema: extractorOutputSchema,
      annotations: extractorAnnotations,
    },
    async (args) => runExtractor(config, args),
  );
}

const transport = new StdioServerTransport();
await server.connect(transport);
