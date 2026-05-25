import { normalizePhone, sortByNewest } from '../utils/formatters';
import { STORAGE_KEYS, readStorage, writeStorage } from './storage';

export const DEFAULT_CLIENT_PASSWORD = 'Client@123';
export const ADMIN_CREDENTIALS = {
  email: 'admin@lombard.com',
  password: 'Admin@123',
};

const SEED_VERSION = 4;

export const ACCOUNT_TYPES = ['Savings', 'Current', 'Offshore'];

const KYC_PROFILES = {
  'user-jean-marc-odier': { status: 'verified', level: 'Tier 3', verifiedAt: '2025-02-14T10:00:00.000Z', panMasked: 'AAAPJ****K', aadhaarMasked: 'XXXX XXXX 4821' },
  'user-helene-portales':  { status: 'verified', level: 'Tier 2', verifiedAt: '2025-04-02T10:00:00.000Z', panMasked: 'BBHPP****L', aadhaarMasked: 'XXXX XXXX 9013' },
  'user-pierre-lullin':    { status: 'pending',  level: 'Tier 1', verifiedAt: null,                      panMasked: 'CCKPL****M', aadhaarMasked: 'XXXX XXXX 7740' },
  'user-sophie-saussure':  { status: 'verified', level: 'Tier 3', verifiedAt: '2025-01-09T10:00:00.000Z', panMasked: 'DDSPS****N', aadhaarMasked: 'XXXX XXXX 6178' },
  'user-marc-lombard':     { status: 'verified', level: 'Tier 2', verifiedAt: '2025-03-21T10:00:00.000Z', panMasked: 'EELPM****P', aadhaarMasked: 'XXXX XXXX 5520' },
};

const seedClients = [
  {
    id: 'user-jean-marc-odier',
    name: 'Jean-Marc Odier',
    email: 'jean.marc@lombard.com',
    phone: '4155558821',
    primaryType: 'Current',
    balance: 12450800,
    accountSuffix: '8821',
    status: 'active',
    relationshipManager: 'Claire Morel',
    location: 'Geneva',
    currency: 'USD',
    offshoreCurrency: 'USD',
    transactions: [
      { type: 'credit', amount: 1250000, description: 'Dubai real estate dividend', category: 'Investment Income', counterparty: 'LO Dubai Desk', accountType: 'Current', daysAgo: 29 },
      { type: 'debit',  amount: 480000,  description: 'Zurich family office drawdown', category: 'Private Withdrawal', counterparty: 'Odier Family Office', accountType: 'Current', daysAgo: 18 },
      { type: 'credit', amount: 930000,  description: 'Monaco fixed income coupon', category: 'Coupon', counterparty: 'Monaco Custody', accountType: 'Savings', daysAgo: 13 },
      { type: 'debit',  amount: 220000,  description: 'Milan art acquisition transfer', category: 'Lifestyle', counterparty: 'Galleria Milano', accountType: 'Current', daysAgo: 8 },
      { type: 'debit',  amount: 640000,  description: 'London property tax reserve', category: 'Tax Reserve', counterparty: 'London Tax Counsel', accountType: 'Current', daysAgo: 2 },
      { type: 'credit', amount: 315000,  description: 'Asia macro strategy profit share', category: 'Investment Income', counterparty: 'Singapore Strategies Desk', accountType: 'Offshore', hoursAgo: 5 },
    ],
  },
  {
    id: 'user-helene-portales',
    name: 'Hélène de Portales',
    email: 'helene.portales@lombard.com',
    phone: '4155554910',
    primaryType: 'Savings',
    balance: 8750200,
    accountSuffix: '4910',
    status: 'active',
    relationshipManager: 'Lucien Favre',
    location: 'Lausanne',
    currency: 'USD',
    offshoreCurrency: 'USD',
    transactions: [
      { type: 'credit', amount: 980000, description: 'Swiss infrastructure distribution', category: 'Distribution', counterparty: 'Swiss Infra Fund', accountType: 'Savings', daysAgo: 31 },
      { type: 'credit', amount: 420000, description: 'Paris treasury coupon sweep', category: 'Coupon', counterparty: 'Paris Treasury Desk', accountType: 'Savings', daysAgo: 21 },
      { type: 'debit',  amount: 160000, description: 'Geneva philanthropy pledge', category: 'Philanthropy', counterparty: 'Fondation Helvetia', accountType: 'Current', daysAgo: 15 },
      { type: 'debit',  amount: 275000, description: 'Cannes villa maintenance reserve', category: 'Property', counterparty: 'Azur Estates', accountType: 'Current', daysAgo: 9 },
      { type: 'credit', amount: 515000, description: 'Structured note maturity proceeds', category: 'Maturity', counterparty: 'Structured Products Desk', accountType: 'Offshore', daysAgo: 4 },
      { type: 'debit',  amount: 190000, description: 'Florence couture settlement', category: 'Lifestyle', counterparty: 'Atelier Firenze', accountType: 'Current', hoursAgo: 9 },
    ],
  },
  {
    id: 'user-pierre-lullin',
    name: 'Pierre Lullin',
    email: 'pierre.lullin@lombard.com',
    phone: '4155553022',
    primaryType: 'Current',
    balance: 3210000,
    accountSuffix: '3022',
    status: 'frozen',
    relationshipManager: 'Margot Stein',
    location: 'Zurich',
    currency: 'USD',
    offshoreCurrency: 'USD',
    transactions: [
      { type: 'credit', amount: 610000, description: 'Hong Kong equity mandate redemption', category: 'Redemption', counterparty: 'Hong Kong Equities Desk', accountType: 'Offshore', daysAgo: 26 },
      { type: 'debit',  amount: 485000, description: 'Lugano bridge financing release', category: 'Financing', counterparty: 'Lugano Projects', accountType: 'Current', daysAgo: 20 },
      { type: 'debit',  amount: 120000, description: 'Private aviation reserve funding', category: 'Lifestyle', counterparty: 'Aero Charter Suisse', accountType: 'Current', daysAgo: 12 },
      { type: 'credit', amount: 310000, description: 'Commodity hedge unwind gain', category: 'Hedge Gain', counterparty: 'Commodities Desk', accountType: 'Savings', daysAgo: 7 },
      { type: 'debit',  amount: 210000, description: 'Compliance escrow hold', category: 'Escrow', counterparty: 'Internal Compliance', accountType: 'Current', daysAgo: 3 },
      { type: 'debit',  amount: 75000,  description: 'Account maintenance adjustment', category: 'Adjustment', counterparty: 'Core Banking Ops', accountType: 'Current', hoursAgo: 18 },
    ],
  },
  {
    id: 'user-sophie-saussure',
    name: 'Sophie de Saussure',
    email: 'sophie.saussure@lombard.com',
    phone: '4155557192',
    primaryType: 'Savings',
    balance: 19890500,
    accountSuffix: '7192',
    status: 'active',
    relationshipManager: 'Etienne Roche',
    location: 'Geneva',
    currency: 'USD',
    offshoreCurrency: 'USD',
    transactions: [
      { type: 'credit', amount: 2250000, description: 'Private equity exit proceeds', category: 'Exit Proceeds', counterparty: 'LO Alternatives Team', accountType: 'Savings', daysAgo: 34 },
      { type: 'debit',  amount: 760000,  description: 'Madrid property completion payment', category: 'Property', counterparty: 'Casa Iberia Holdings', accountType: 'Current', daysAgo: 24 },
      { type: 'credit', amount: 1180000, description: 'Global macro fund distribution', category: 'Distribution', counterparty: 'Global Macro Desk', accountType: 'Offshore', daysAgo: 14 },
      { type: 'debit',  amount: 340000,  description: 'Family trust annual allocation', category: 'Trust Distribution', counterparty: 'Saussure Family Trust', accountType: 'Savings', daysAgo: 10 },
      { type: 'debit',  amount: 525000,  description: 'Luxury collection insurance reserve', category: 'Insurance', counterparty: 'Helvetia Art Insurance', accountType: 'Current', daysAgo: 5 },
      { type: 'credit', amount: 470000,  description: 'US treasury ladder coupon sweep', category: 'Coupon', counterparty: 'US Rates Desk', accountType: 'Offshore', hoursAgo: 6 },
    ],
  },
  {
    id: 'user-marc-lombard',
    name: 'Marc-Antoine Lombard',
    email: 'marc.antoine@lombard.com',
    phone: '4155559011',
    primaryType: 'Current',
    balance: 5430900,
    accountSuffix: '9011',
    status: 'active',
    relationshipManager: 'Nicolas Gasser',
    location: 'Geneva',
    currency: 'USD',
    offshoreCurrency: 'USD',
    transactions: [
      { type: 'credit', amount: 720000, description: 'Senior notes coupon distribution', category: 'Coupon', counterparty: 'Fixed Income Desk', accountType: 'Current', daysAgo: 27 },
      { type: 'debit',  amount: 280000, description: 'Brussels art patronage transfer', category: 'Philanthropy', counterparty: 'Fondation Europa', accountType: 'Current', daysAgo: 19 },
      { type: 'credit', amount: 355000, description: 'Precious metals hedge realization', category: 'Hedge Gain', counterparty: 'Metals Desk', accountType: 'Savings', daysAgo: 11 },
      { type: 'debit',  amount: 195000, description: 'Private school trust disbursement', category: 'Trust Distribution', counterparty: 'Lombard Education Trust', accountType: 'Savings', daysAgo: 7 },
      { type: 'credit', amount: 240000, description: 'Sovereign bond maturity proceeds', category: 'Maturity', counterparty: 'Rates Settlement Team', accountType: 'Offshore', daysAgo: 4 },
      { type: 'debit',  amount: 132000, description: 'Geneva atelier operating reserve', category: 'Operating Reserve', counterparty: 'Atelier Genevois', accountType: 'Current', hoursAgo: 7 },
    ],
  },
];

function createDateFromOffset({ daysAgo, hoursAgo }) {
  const date = new Date();

  if (typeof hoursAgo === 'number') {
    date.setHours(date.getHours() - hoursAgo, 10, 0, 0);
    return date.toISOString();
  }

  date.setDate(date.getDate() - daysAgo);
  date.setHours(11, 30, 0, 0);
  return date.toISOString();
}

export function generateReference(prefix = 'LO') {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${datePart}-${randomPart}`;
}

function buildAccountSet(userId, primaryType, primaryBalance, accountSuffix, baseCurrency, offshoreCurrency) {
  // Distribute funds: primary = full seed balance; secondary = 30%, offshore = 15%.
  const secondaryType = primaryType === 'Savings' ? 'Current' : 'Savings';
  const suffixInt = Number(accountSuffix);
  const secondarySuffix = `${(suffixInt + 17) % 10000}`.padStart(4, '0');
  const offshoreSuffix = `${(suffixInt + 71) % 10000}`.padStart(4, '0');

  const accountsByType = {
    [primaryType]: {
      id: `${userId}-${primaryType.toLowerCase()}`,
      type: primaryType,
      balance: primaryBalance,
      currency: baseCurrency,
      maskedNumber: `**** **** **** ${accountSuffix}`,
      status: 'active',
    },
    [secondaryType]: {
      id: `${userId}-${secondaryType.toLowerCase()}`,
      type: secondaryType,
      balance: Math.round(primaryBalance * 0.3),
      currency: baseCurrency,
      maskedNumber: `**** **** **** ${secondarySuffix}`,
      status: 'active',
    },
    Offshore: {
      id: `${userId}-offshore`,
      type: 'Offshore',
      balance: Math.round(primaryBalance * 0.15),
      currency: offshoreCurrency,
      maskedNumber: `**** **** **** ${offshoreSuffix}`,
      status: 'active',
    },
  };

  return ACCOUNT_TYPES.map((type) => accountsByType[type]);
}

function buildCards(userId, accountSuffix, status, currency) {
  const suffixInt = Number(accountSuffix);
  const secondCardSuffix = `${(suffixInt + 37) % 10000}`.padStart(4, '0');

  return [
    {
      id: `${userId}-card-1`,
      name: 'Signature Reserve',
      brand: 'Visa Infinite',
      maskedNumber: `**** **** **** ${accountSuffix}`,
      spendingLimit: 250000,
      status,
      currency,
      expiry: '11/29',
    },
    {
      id: `${userId}-card-2`,
      name: 'Travel Privilege',
      brand: 'Mastercard World Elite',
      maskedNumber: `**** **** **** ${secondCardSuffix}`,
      spendingLimit: 120000,
      status,
      currency,
      expiry: '08/30',
    },
  ];
}

function buildUserRecordFromSeed(seed) {
  const createdAt = new Date().toISOString();
  const accounts = buildAccountSet(seed.id, seed.primaryType, seed.balance, seed.accountSuffix, seed.currency, seed.offshoreCurrency);
  const accountByType = Object.fromEntries(accounts.map((account) => [account.type, account]));

  const transactionTemplates = seed.transactions.map((entry, index) => ({
    ...entry,
    createdAt: createDateFromOffset(entry),
    id: `${seed.id}-seed-${index + 1}`,
    reference: generateReference('LO'),
  }));

  const chronologicalTransactions = [];
  // Compute running balances per-account.
  const runningByType = Object.fromEntries(accounts.map((account) => [account.type, account.balance]));
  const initialByType = { ...runningByType };

  // Net change per account from the templates.
  const netByType = { Savings: 0, Current: 0, Offshore: 0 };
  transactionTemplates.forEach((tx) => {
    const delta = tx.type === 'credit' ? tx.amount : -tx.amount;
    netByType[tx.accountType] = (netByType[tx.accountType] || 0) + delta;
  });

  // Re-anchor each account's "starting" balance so that after replaying the
  // chronological transactions we land on the seed balance for that account.
  const openingByType = {};
  for (const type of ACCOUNT_TYPES) {
    openingByType[type] = initialByType[type] - netByType[type];
    runningByType[type] = openingByType[type];
  }

  // Replay in chronological order.
  transactionTemplates
    .sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt))
    .forEach((tx) => {
      const account = accountByType[tx.accountType];
      const delta = tx.type === 'credit' ? tx.amount : -tx.amount;
      runningByType[tx.accountType] += delta;

      chronologicalTransactions.push({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        currency: account.currency,
        description: tx.description,
        category: tx.category,
        reference: tx.reference,
        counterparty: tx.counterparty,
        createdAt: tx.createdAt,
        balanceAfter: runningByType[tx.accountType],
        accountId: account.id,
        accountType: tx.accountType,
        userId: seed.id,
        userName: seed.name,
      });
    });

  // Final balances already match the seed (we anchored them), so just write back.
  for (const type of ACCOUNT_TYPES) {
    accountByType[type].balance = runningByType[type];
  }

  const openingDate = new Date(chronologicalTransactions[0]?.createdAt || createdAt);
  openingDate.setDate(openingDate.getDate() - 7);

  const balanceHistory = [
    {
      id: `${seed.id}-opening-balance`,
      label: 'Opening balance',
      balance: Object.values(initialByType).reduce((sum, value) => sum + value, 0),
      createdAt: openingDate.toISOString(),
    },
    ...chronologicalTransactions.map((transaction) => ({
      id: `${transaction.id}-history`,
      label: `${transaction.accountType}: ${transaction.description}`,
      balance: transaction.balanceAfter,
      createdAt: transaction.createdAt,
    })),
  ];

  return {
    id: seed.id,
    role: 'user',
    name: seed.name,
    email: seed.email,
    phone: seed.phone,
    password: DEFAULT_CLIENT_PASSWORD,
    status: seed.status,
    accountType: seed.primaryType,
    location: seed.location,
    relationshipManager: seed.relationshipManager,
    accounts,
    cards: buildCards(seed.id, seed.accountSuffix, seed.status, seed.currency),
    balanceHistory: sortByNewest(balanceHistory),
    transactions: sortByNewest(chronologicalTransactions),
    security: {
      twoFactorEnabled: true,
      biometricsEnabled: true,
      tempAccessCode: null,
    },
    kyc: {
      ...(KYC_PROFILES[seed.id] || { status: 'pending', level: 'Tier 1', verifiedAt: null, panMasked: '----', aadhaarMasked: '----' }),
      documents: [],
    },
    createdAt,
    updatedAt: createdAt,
  };
}

function buildSeedState() {
  const admin = {
    id: 'admin-lombard-odier',
    role: 'admin',
    name: 'Treasury Control Desk',
    email: ADMIN_CREDENTIALS.email,
    phone: '4155550001',
    password: ADMIN_CREDENTIALS.password,
    status: 'active',
    title: 'Private Banking Operations',
    accounts: [],
    cards: [],
    transactions: [],
    balanceHistory: [],
    security: { twoFactorEnabled: true, biometricsEnabled: true, tempAccessCode: null },
    kyc: { status: 'verified', level: 'Tier 3', verifiedAt: new Date().toISOString(), panMasked: '----', aadhaarMasked: '----', documents: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const users = [admin, ...seedClients.map(buildUserRecordFromSeed)];
  const transactionLogs = sortByNewest(
    users
      .filter((user) => user.role === 'user')
      .flatMap((user) => user.transactions)
  );

  return {
    version: SEED_VERSION,
    seededAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: 'mock',
    users,
    transactionLogs,
  };
}

export async function getBankData() {
  return readStorage(STORAGE_KEYS.bankState, null);
}

export async function saveBankData(state) {
  const nextState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  await writeStorage(STORAGE_KEYS.bankState, nextState);
  return nextState;
}

export async function ensureSeedData() {
  const existingState = await getBankData();

  if (existingState?.version === SEED_VERSION && existingState.users?.length) {
    return existingState;
  }

  const seedState = buildSeedState();
  await saveBankData(seedState);
  return seedState;
}

export function buildUserRecord(values) {
  const createdAt = new Date().toISOString();
  const userId = `user-${Date.now()}`;
  const digits = normalizePhone(values.phone);
  const accountSuffix = `${digits.slice(-4) || `${Date.now()}`.slice(-4)}`.padStart(4, '0');
  const initialBalance = Number(values.initialBalance || 0);
  const status = values.status || 'active';
  const baseCurrency = values.currency || 'USD';
  const offshoreCurrency = 'USD';

  const accounts = buildAccountSet(userId, 'Current', initialBalance, accountSuffix, baseCurrency, offshoreCurrency);
  // Override balances: brand-new client gets initialBalance on Current, 0 elsewhere.
  accounts.forEach((account) => {
    account.balance = account.type === 'Current' ? initialBalance : 0;
    account.status = status;
  });

  return {
    id: userId,
    role: 'user',
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    phone: digits,
    password: DEFAULT_CLIENT_PASSWORD,
    status,
    accountType: 'Current',
    location: 'Geneva',
    relationshipManager: values.relationshipManager.trim(),
    accounts,
    cards: buildCards(userId, accountSuffix, status, baseCurrency),
    balanceHistory: [
      {
        id: `history-${Date.now()}`,
        label: 'Initial funding (Current)',
        balance: initialBalance,
        createdAt,
      },
    ],
    transactions: [],
    security: {
      twoFactorEnabled: false,
      biometricsEnabled: true,
      tempAccessCode: null,
    },
    kyc: { status: 'pending', level: 'Tier 1', verifiedAt: null, panMasked: '----', aadhaarMasked: '----', documents: [] },
    createdAt,
    updatedAt: createdAt,
  };
}

export function buildDisbursementTransaction({ user, accountType, amount, description, reference, category, actorName, notes }) {
  const account = user.accounts.find((entry) => entry.type === accountType);

  if (!account) {
    throw new Error(`Recipient does not have a ${accountType} account.`);
  }

  const createdAt = new Date().toISOString();
  const balanceAfter = account.balance + Number(amount);

  return {
    id: `tx-${Date.now()}`,
    type: 'credit',
    amount: Number(amount),
    currency: account.currency,
    description: description.trim(),
    category,
    reference: reference.trim() || generateReference('LO'),
    counterparty: actorName,
    notes: notes?.trim() || null,
    createdAt,
    balanceAfter,
    accountId: account.id,
    accountType: account.type,
    userId: user.id,
    userName: user.name,
  };
}

export function totalAccountsBalance(accounts = []) {
  return accounts.reduce((sum, account) => sum + Number(account.balance || 0), 0);
}
