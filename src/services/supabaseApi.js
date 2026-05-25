import { getSupabase, supabaseEnabled, KYC_BUCKET } from './supabase';
import { sortByNewest } from '../utils/formatters';

// ---------------------------------------------------------------------------
// supabaseApi.js — thin facade over Supabase that returns data in the same
// shape the rest of the app already expects (bankState, user.accounts[],
// user.transactions[], user.kyc).  This lets every screen stay backend-agnostic.
// ---------------------------------------------------------------------------

function mapProfileRow(row, accounts, transactions, kycDocs) {
  const ownAccounts = accounts.filter((account) => account.user_id === row.id);
  const ownTransactions = transactions.filter((tx) => tx.user_id === row.id);

  return {
    id: row.id,
    role: row.role,
    name: row.full_name,
    email: row.email,
    phone: row.phone || '',
    status: row.status,
    accountType: ownAccounts[0]?.type || 'Current',
    location: row.location || 'Geneva',
    relationshipManager: row.relationship_manager || 'Advisory Desk',
    accounts: ownAccounts
      .sort((a, b) => ['Savings', 'Current', 'Offshore'].indexOf(a.type) - ['Savings', 'Current', 'Offshore'].indexOf(b.type))
      .map((account) => ({
        id: account.id,
        type: account.type,
        balance: Number(account.balance),
        currency: account.currency,
        maskedNumber: account.masked_number,
        status: account.status,
      })),
    cards: [],
    balanceHistory: ownTransactions.map((tx) => ({
      id: `${tx.id}-history`,
      label: tx.description,
      balance: Number(tx.balance_after),
      createdAt: tx.created_at,
    })),
    transactions: sortByNewest(
      ownTransactions.map((tx) => ({
        id: tx.id,
        type: tx.type,
        amount: Number(tx.amount),
        currency: tx.currency,
        description: tx.description,
        category: tx.category,
        reference: tx.reference,
        counterparty: tx.counterparty,
        notes: tx.notes,
        createdAt: tx.created_at,
        balanceAfter: Number(tx.balance_after),
        accountId: tx.account_id,
        accountType: ownAccounts.find((account) => account.id === tx.account_id)?.type || null,
        userId: tx.user_id,
        userName: row.full_name,
      }))
    ),
    security: {
      twoFactorEnabled: false,
      biometricsEnabled: true,
      tempAccessCode: null,
    },
    kyc: {
      status: row.kyc_status,
      level: row.kyc_level,
      verifiedAt: row.kyc_verified_at,
      panMasked: row.kyc_pan_masked || '----',
      aadhaarMasked: row.kyc_aadhaar_masked || '----',
      documents: kycDocs.filter((doc) => doc.user_id === row.id),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function hydrateBankStateFromSupabase() {
  const supabase = getSupabase();

  if (!supabase) {
    return null;
  }

  const [profilesRes, accountsRes, txRes, kycRes] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('accounts').select('*'),
    supabase.from('transactions').select('*').order('created_at', { ascending: false }),
    supabase.from('kyc_documents').select('*'),
  ]);

  for (const res of [profilesRes, accountsRes, txRes, kycRes]) {
    if (res.error) {
      throw res.error;
    }
  }

  const users = profilesRes.data.map((row) =>
    mapProfileRow(row, accountsRes.data, txRes.data, kycRes.data)
  );

  const transactionLogs = sortByNewest(
    txRes.data.map((tx) => {
      const owner = profilesRes.data.find((profile) => profile.id === tx.user_id);
      const account = accountsRes.data.find((acc) => acc.id === tx.account_id);
      return {
        id: tx.id,
        type: tx.type,
        amount: Number(tx.amount),
        currency: tx.currency,
        description: tx.description,
        category: tx.category,
        reference: tx.reference,
        counterparty: tx.counterparty,
        notes: tx.notes,
        createdAt: tx.created_at,
        balanceAfter: Number(tx.balance_after),
        accountId: tx.account_id,
        accountType: account?.type || null,
        userId: tx.user_id,
        userName: owner?.full_name || '',
      };
    })
  );

  return {
    version: 'supabase',
    seededAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    users,
    transactionLogs,
    source: 'supabase',
  };
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signInWithPassword({ email, password }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw error;
  return data;
}

export async function signUpWithPassword({ email, password, fullName, phone }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { full_name: fullName.trim(), phone: phone || '' } },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const supabase = getSupabase();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getCurrentSession() {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session || null;
}

export function onAuthStateChange(callback) {
  const supabase = getSupabase();
  if (!supabase) return { data: { subscription: { unsubscribe: () => {} } } };
  return supabase.auth.onAuthStateChange((_event, session) => callback(session));
}

export async function sendPasswordResetEmail(email) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
  if (error) throw error;
}

export async function fetchProfile(userId) {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// Admin: disbursement + KYC verification (server-side RPCs)
// ---------------------------------------------------------------------------

export async function adminSendFunds({ userId, accountType, amount, description, category, reference, notes }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { data, error } = await supabase.rpc('admin_send_funds', {
    p_user_id: userId,
    p_account_type: accountType,
    p_amount: amount,
    p_description: description,
    p_category: category,
    p_reference: reference,
    p_notes: notes || null,
  });
  if (error) throw error;
  return data;
}

export async function adminSetKyc({ userId, status, notes, level }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { data, error } = await supabase.rpc('admin_set_kyc', {
    p_user_id: userId,
    p_status: status,
    p_notes: notes || null,
    p_level: level || 'Tier 2',
  });
  if (error) throw error;
  return data;
}

export async function adminToggleAccountStatus({ accountId, nextStatus }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { error } = await supabase.from('accounts').update({ status: nextStatus }).eq('id', accountId);
  if (error) throw error;
}

export async function adminToggleUserStatus({ userId, nextStatus }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');
  const { error: profileError } = await supabase.from('profiles').update({ status: nextStatus }).eq('id', userId);
  if (profileError) throw profileError;
  const { error: accountsError } = await supabase.from('accounts').update({ status: nextStatus }).eq('user_id', userId);
  if (accountsError) throw accountsError;
}

// ---------------------------------------------------------------------------
// KYC document uploads (client side)
// ---------------------------------------------------------------------------

export async function uploadKycDocument({ userId, docType, fileUri, fileName, mimeType }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('supabase_not_configured');

  // Read the file using fetch so we work on RN + web with the same code path.
  const response = await fetch(fileUri);
  const blob = await response.blob();
  const path = `${userId}/${Date.now()}-${docType}-${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(KYC_BUCKET)
    .upload(path, blob, { contentType: mimeType || blob.type || 'application/octet-stream', upsert: false });

  if (uploadError) throw uploadError;

  const { data: docRow, error: insertError } = await supabase
    .from('kyc_documents')
    .insert({ user_id: userId, doc_type: docType, storage_path: path, status: 'pending' })
    .select()
    .single();

  if (insertError) throw insertError;

  // Bump the profile so the dashboard reflects 'pending' immediately.
  await supabase.from('profiles').update({ kyc_status: 'pending' }).eq('id', userId);

  return docRow;
}

export async function signedKycUrl(storagePath) {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.storage.from(KYC_BUCKET).createSignedUrl(storagePath, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

export { supabaseEnabled };
