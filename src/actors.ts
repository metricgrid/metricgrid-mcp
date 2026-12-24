import { z } from "zod";

export const deltaFields = {
  deltaMode: z
    .enum(["off", "new_only", "new_and_changed"])
    .optional()
    .describe("Stateful delta mode ($0 on unchanged rows). 'new_only' emits unseen IDs; 'new_and_changed' emits new or modified records."),
  stateStoreName: z
    .string()
    .optional()
    .describe("Optional Apify Named Key-Value Store for persisting delta state across scheduled runs."),
  webhookUrl: z
    .string()
    .url()
    .optional()
    .or(z.literal(""))
    .describe("Optional HTTPS webhook URL that receives a JSON POST only when new or changed records are detected."),
  flattenForClay: z
    .boolean()
    .optional()
    .describe("When true, hoists nested _signals, _delta, contact, and enrichment fields into flat top-level columns for Clay, n8n, and Sheets."),
};

export const samGovInputShape = {
  keywords: z.string().optional().describe("Search text sent as the SAM.gov q parameter (e.g., 'cybersecurity', 'fasteners')."),
  naicsCodes: z.array(z.string()).optional().describe("2 to 6 digit NAICS codes (e.g., ['541512', '332722'])."),
  setAsideTypes: z.array(z.string()).optional().describe("Set-aside codes: SBA, 8A, HZC, SDVOSBC, WOSB, EDWOSB, or VSA."),
  noticeTypes: z.array(z.string()).optional().describe("Notice types: presolicitation, solicitation, combined, award, justification, sources-sought, or special-notice."),
  postedFrom: z.string().optional().describe("Inclusive posted start date, YYYY-MM-DD (applied to the UTC calendar day)."),
  postedTo: z.string().optional().describe("Inclusive posted end date, YYYY-MM-DD (applied to the UTC calendar day)."),
  activeOnly: z.boolean().optional().describe("When true (default), returns active notices only."),
  solicitationNumber: z.string().optional().describe("Exact solicitation number for a single-row lookup (overrides keywords)."),
  maxItems: z.number().int().min(1).max(2000).optional().describe("Hard cap on returned opportunities (default 100, max 2000)."),
  pscCodes: z.array(z.string()).optional().describe("Optional product/service codes (e.g., ['S222'])."),
  placeOfPerformanceStates: z.array(z.string()).optional().describe("Optional 2-letter US state codes for place of performance (e.g., ['TX'])."),
  responseDeadlineFrom: z.string().optional().describe("Optional response deadline start, YYYY-MM-DD."),
  responseDeadlineTo: z.string().optional().describe("Optional response deadline end, YYYY-MM-DD."),
  agencyNames: z.array(z.string()).optional().describe("Optional agency name filters (e.g., ['Interior', 'Defense', 'Veterans Affairs'])."),
  agencyOrganizationIds: z.array(z.string()).optional().describe("Optional SAM.gov organization IDs, not agency names (e.g., ['100013241'] for Forest Service)."),
  includeDetails: z.boolean().optional().describe("When true (default), reads each notice's detail record and attachments to fill NAICS, PSC, set-aside, contacts, place of performance, description, attachments, and award winner."),
  includePastAwards: z.boolean().optional().describe("When true (default), adds the largest USAspending.gov awards in the notice's own NAICS code as market context (not the previous winner of that contract)."),
  ...deltaFields,
};

export const secFormDInputShape = {
  startDate: z.string().optional().describe("Inclusive filing start date in YYYY-MM-DD format (sent to EDGAR as startdt)."),
  endDate: z.string().optional().describe("Inclusive filing end date in YYYY-MM-DD format (sent to EDGAR as enddt)."),
  minOfferingAmount: z.number().int().min(0).optional().describe("Keep filings whose XML total offering amount is at least this many USD."),
  maxOfferingAmount: z.number().int().min(0).optional().describe("Keep filings whose XML total offering amount is at most this many USD."),
  industryGroup: z.string().optional().describe("Exact Form D XML industry group, case-insensitive (e.g., 'Other Technology', 'Biotechnology')."),
  state: z.string().optional().describe("Two-letter US state or country code from issuer address (e.g., 'CA', 'NY', 'WA')."),
  cik: z.string().optional().describe("SEC CIK (digits only, leading zeros optional) for a single-company lookup."),
  maxItems: z.number().int().min(1).max(500).optional().describe("Hard cap on saved filings (default 50, max 500)."),
  excludePooledFunds: z.boolean().optional().describe("When true, filters out ~60-70% of Form D filings from hedge funds, PE funds, REITs, and SPVs to return operating startups only. Applied before maxItems is counted."),
  minAmountSold: z.number().min(0).optional().describe("Keep filings whose totalAmountSold is at least this many USD."),
  minInvestors: z.number().int().min(0).optional().describe("Keep filings with at least this many investors already invested."),
  filingType: z.enum(["all", "new_only", "amendments_only"]).optional().describe("Filter between initial Form D filings and Form D/A amendments (default 'all')."),
  latestPerIssuer: z.boolean().optional().describe("Keep only the newest filing per CIK in the window."),
  ...deltaFields,
};

export const fmcsaCarrierInputShape = {
  phyState: z.string().optional().describe("Two-letter US physical state code (e.g., 'TX', 'CO', 'CA')."),
  minPowerUnits: z.number().int().min(0).optional().describe("Minimum fleet power units (numeric floor)."),
  maxPowerUnits: z.number().int().min(0).optional().describe("Maximum fleet power units (numeric ceiling)."),
  minDrivers: z.number().int().min(0).optional().describe("Minimum total drivers (numeric floor)."),
  maxDrivers: z.number().int().min(0).optional().describe("Maximum total drivers (numeric ceiling)."),
  carrierOperation: z.enum(["A", "B", "C"]).optional().describe("Carrier operation: A = interstate, B = intrastate hazmat, C = intrastate non-hazmat."),
  addedAfter: z.string().optional().describe("Inclusive authority add_date start in YYYY-MM-DD format (use for newly registered authorities)."),
  addedBefore: z.string().optional().describe("Inclusive authority add_date end in YYYY-MM-DD format."),
  cargo: z.array(z.string()).optional().describe("Cargo flags to match (e.g., ['General freight', 'Refrigerated food'])."),
  dotNumber: z.string().optional().describe("Exact USDOT number for a single-row carrier lookup."),
  maxItems: z.number().int().min(1).max(5000).optional().describe("Hard cap on returned carriers (default 100, max 5000)."),
  includeMotusJoin: z.boolean().optional().describe("When true (default), joins live 2026 DOT Socrata MOTUS Complete Insurance (6w58-hmdi), MOTUS Complete Carrier authority (b7hi-urve), and Out-of-Service Orders."),
  usdotStatus: z.enum(["A", "I"]).optional().describe("USDOT status code: A = Active, I = Inactive."),
  authorityStatus: z.enum(["Active", "Inactive", "Pending", "Withdrawn"]).optional().describe("Keep carriers whose 2026 MOTUS operating authority matches this status (requires includeMotusJoin: true)."),
  hasInsurance: z.boolean().optional().describe("Keep only carriers with a MOTUS insurance policy on file."),
  renewalWithinDays: z.number().int().min(0).optional().describe("Keep only carriers whose estimated BIPD policy anniversary is within this many days (e.g., 30, 60, 90)."),
  entityType: z.enum(["carrier", "broker", "freight_forwarder"]).optional().describe("Filter by role: carrier, broker, or freight_forwarder."),
  ...deltaFields,
};

export const euUkTendersInputShape = {
  noticeId: z.string().optional().describe("Single procurement notice lookup by EU TED publication number (e.g., '850550-2026') or UK FTS notice ID."),
  noticeStage: z.enum(["open_tenders", "all", "awards", "planning"]).optional().describe("Procurement stage filter. Default 'open_tenders' returns only active competitions; use 'all' for every notice type, 'awards' for award notices, 'planning' for early market engagement."),
  sourceMode: z.enum(["BOTH", "EU_TED", "UK_FTS"]).optional().describe("Data sources to query: BOTH (default), EU_TED, or UK_FTS."),
  keywords: z.string().optional().describe("Optional keyword filter across notice titles and descriptions on EU TED, and titles, descriptions, and buyer names on UK FTS (e.g., 'software', 'medical')."),
  country: z.string().optional().describe("Optional ISO-2, ISO-3, or alias country code (e.g., 'DE'/'DEU', 'FR'/'FRA', 'UK'/'GB'/'GBR')."),
  cpvCode: z.string().optional().describe("Optional CPV classification prefix (e.g., '72' for IT services, '3314' for medical consumables)."),
  publishedSinceDays: z.number().int().min(1).max(365).optional().describe("Look-back window in days from today (default 14, max 365)."),
  maxItems: z.number().int().min(1).max(1000).optional().describe("Strict maximum unique procurement notices (default 25, max 1000)."),
  ...deltaFields,
};

export const ukCompanyInputShape = {
  companyNumber: z.string().optional().describe("Single UK company lookup by 8-character Companies House number (e.g., '00445790')."),
  searchQuery: z.string().optional().describe("Company name or keyword to search on UK Companies House (e.g., 'tesco', 'fintech')."),
  sicCodes: z.array(z.string()).optional().describe("Optional 5-digit UK SIC 2007 industry codes (e.g., ['62020'])."),
  location: z.string().optional().describe("Optional town, county, or part of the registered office address (e.g., 'London', 'Manchester')."),
  incorporatedFrom: z.string().optional().describe("Optional earliest incorporation date, YYYY-MM-DD."),
  incorporatedTo: z.string().optional().describe("Optional latest incorporation date, YYYY-MM-DD."),
  companyNumbers: z.array(z.string()).optional().describe("Optional list of 8-character UK company numbers to look up directly (e.g., ['00445790', '09384423'])."),
  companyStatus: z.enum(["all", "active", "dissolved", "liquidation"]).optional().describe("Filter by company status (default 'all')."),
  includeOfficers: z.boolean().optional().describe("When true (default), attaches directors and secretaries."),
  maxOfficersPerCompany: z.number().int().min(0).max(25).optional().describe("Maximum officers per company (default 5, max 25)."),
  includeFilings: z.boolean().optional().describe("When true (default), attaches recent filing history metadata."),
  maxFilingsPerCompany: z.number().int().min(0).max(25).optional().describe("Maximum recent filings per company (default 5, max 25)."),
  maxItems: z.number().int().min(1).max(500).optional().describe("Strict maximum unique UK companies (default 25, max 500)."),
  currentNameOnly: z.boolean().optional().describe("When searching by name, exclude companies that matched only on a previous name (default false)."),
  includePsc: z.boolean().optional().describe("When true (default), attaches persons with significant control and any PSC exemption reason."),
  includeGazetteInsolvency: z.boolean().optional().describe("When true (default), joins The Gazette (London Gazette) insolvency & winding-up feed into the 0-100 filing & status risk score."),
  ...deltaFields,
};

export interface MetricGridToolDef {
  toolName: string;
  actorId: string;
  actorSlug: string;
  pricePer1k: string;
  title: string;
  description: string;
  inputShape: z.ZodRawShape;
}

export const METRICGRID_TOOLS: readonly MetricGridToolDef[] = [
  {
    toolName: "search_sam_gov",
    actorId: "rBfY4nammhKe9o21q",
    actorSlug: "metricgrid/sam-gov-contracts-extractor",
    pricePer1k: "$2.50/1k",
    title: "SAM.gov Contracts + USAspending NAICS Market History",
    description:
      "Search US federal contract opportunities on SAM.gov with each notice's detail record (contacts, NAICS, PSC, set-aside, attachments, award winner), USAspending.gov NAICS market history, urgency signals, and email hygiene. No SAM.gov API key required. Pay-per-event ($2.50/1k; $0 on unchanged rows in deltaMode).",
    inputShape: samGovInputShape,
  },
  {
    toolName: "search_sec_form_d",
    actorId: "dprP72ocPDHIp5Y5b",
    actorSlug: "metricgrid/sec-form-d-funding-extractor",
    pricePer1k: "$3.00/1k",
    title: "SEC Form D Operating Startups & Net-New Raises",
    description:
      "Extract SEC EDGAR Form D and Form D/A private funding filings with operating-startup classification (optional pooled-fund/REIT/SPV exclusion) and net-new capital math on amendments. No API key required. Pay-per-event ($1.90/1k; $0 on unchanged rows in deltaMode).",
    inputShape: secFormDInputShape,
  },
  {
    toolName: "lookup_fmcsa_carrier",
    actorId: "WDGGrFaaUrFBqWQCS",
    actorSlug: "metricgrid/fmcsa-dot-carrier-extractor",
    pricePer1k: "$1.90/1k",
    title: "FMCSA US DOT + 2026 MOTUS Insurance & Authority",
    description:
      "Query US trucking carriers by USDOT number or fleet/state/authority filters, joined with live 2026 DOT Socrata MOTUS insurance, BIPD renewal windows, carrier authority status, and Out-of-Service orders. No API key required. Pay-per-event ($1.90/1k; $0 on unchanged rows in deltaMode).",
    inputShape: fmcsaCarrierInputShape,
  },
  {
    toolName: "search_eu_uk_tenders",
    actorId: "1IME0dAbg0DjdfR1u",
    actorSlug: "metricgrid/eu-uk-public-tenders-extractor",
    pricePer1k: "$2.50/1k",
    title: "EU TED & UK Find a Tender Public Procurement",
    description:
      "Search EU Tenders Electronic Daily (TED) and UK Find a Tender (FTS) public procurement notices with extracted buyer emails, phones, CPV codes, and single-notice lookup. No API key required. Pay-per-event ($2.50/1k; $0 on unchanged rows in deltaMode).",
    inputShape: euUkTendersInputShape,
  },
  {
    toolName: "lookup_uk_company",
    actorId: "sEd1yI3BxAykiWEP0",
    actorSlug: "metricgrid/uk-companies-house-extractor",
    pricePer1k: "$2.50/1k",
    title: "UK Companies House + London Gazette Insolvency KYB",
    description:
      "Look up UK companies by company number or search query with directors, recent filings, London Gazette insolvency notices, and deterministic 0-100 filing & status risk scoring (filing, status, charges and insolvency signals, not financial accounts). No Companies House API key required. Pay-per-event ($2.50/1k; $0 on unchanged rows in deltaMode).",
    inputShape: ukCompanyInputShape,
  },
] as const;
