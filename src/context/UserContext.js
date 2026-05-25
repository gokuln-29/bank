import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  ACCOUNT_TYPES,
  buildDisbursementTransaction,
  buildUserRecord,
  ensureSeedData,
  generateReference,
  getBankData,
  saveBankData,
} from '../services/mockApi';
import {
  adminSendFunds,
  adminSetKyc,
  adminToggleUserStatus,
  hydrateBankStateFromSupabase,
  uploadKycDocument,
} from '../services/supabaseApi';
import { supabaseEnabled } from '../services/supabase';
import { normalizePhone, sortByNewest } from '../utils/formatters';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [bankState, setBankState] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const bootstrap = useCallback(async () => {
    try {
      if (supabaseEnabled) {
        try {
          const liveState = await hydrateBankStateFromSupabase();
          if (liveState) {
            setBankState(liveState);
            setIsReady(true);
            return;
          }
        } catch (error) {
          console.warn('[UserContext] Supabase hydration failed, falling back to local seed:', error?.message || error);
        }
      }

      const seededState = await ensureSeedData();
      setBankState(seededState);
      setIsReady(true);
    } catch (error) {
      console.error('[UserContext] Bootstrap failed:', error);
      // Ensure isReady is set to true even on error so app doesn't hang
      setIsReady(true);
      // Retry with seed data as fallback
      try {
        const seededState = await ensureSeedData();
        setBankState(seededState);
      } catch (fallbackError) {
        console.error('[UserContext] Fallback seed data failed:', fallbackError);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      await bootstrap();
      if (!active) return;
    })();

    return () => {
      active = false;
    };
  }, [bootstrap]);

  async function persistMock(nextState) {
    setBankState(nextState);
    const savedState = await saveBankData(nextState);
    setBankState(savedState);
    return savedState;
  }

  async function refresh() {
    if (supabaseEnabled) {
      try {
        const liveState = await hydrateBankStateFromSupabase();
        if (liveState) {
          setBankState(liveState);
          return liveState;
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('[supabase] refresh failed:', error?.message || error);
      }
    }

    const latestState = (await getBankData()) || (await ensureSeedData());
    setBankState(latestState);
    return latestState;
  }

  // -----------------------------------------------------------------
  // Admin actions
  // -----------------------------------------------------------------

  async function toggleUserFrozen(userId) {
    if (supabaseEnabled && bankState?.source === 'supabase') {
      const user = bankState.users.find((entry) => entry.id === userId);
      const nextStatus = user?.status === 'active' ? 'frozen' : 'active';
      await adminToggleUserStatus({ userId, nextStatus });
      await refresh();
      return bankState;
    }

    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.id !== userId) {
          return user;
        }

        const nextStatus = user.status === 'active' ? 'frozen' : 'active';

        return {
          ...user,
          status: nextStatus,
          accounts: user.accounts.map((account) => ({ ...account, status: nextStatus })),
          cards: user.cards.map((card) => ({ ...card, status: nextStatus })),
          updatedAt: new Date().toISOString(),
        };
      }),
    };

    return persistMock(nextState);
  }

  async function toggleCardFrozen(userId, cardId) {
    // Card-level controls live only in the mock today.
    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.id !== userId) {
          return user;
        }

        return {
          ...user,
          cards: user.cards.map((card) => {
            if (card.id !== cardId) {
              return card;
            }

            return {
              ...card,
              status: card.status === 'active' ? 'frozen' : 'active',
            };
          }),
          updatedAt: new Date().toISOString(),
        };
      }),
    };

    return persistMock(nextState);
  }

  async function createUser(values) {
    // Admin-side "Add User" stays in the mock dataset.  In production with
    // Supabase enabled, clients sign themselves up via SignUpScreen and the
    // database trigger provisions the three accounts.
    const email = values.email.trim().toLowerCase();
    const phone = normalizePhone(values.phone);
    const duplicate = bankState.users.find((user) => user.email === email || user.phone === phone);

    if (duplicate) {
      throw new Error('A client with that email or phone already exists.');
    }

    const newUser = buildUserRecord(values);
    const nextState = {
      ...bankState,
      users: sortByNewest([...bankState.users, newUser]),
    };

    await persistMock(nextState);
    return newUser;
  }

  async function issueTemporaryAccessCode(email) {
    const normalizedEmail = email.trim().toLowerCase();
    let issuedCode = null;

    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.email !== normalizedEmail) {
          return user;
        }

        issuedCode = generateReference('OTP');

        return {
          ...user,
          security: { ...user.security, tempAccessCode: issuedCode },
          updatedAt: new Date().toISOString(),
        };
      }),
    };

    if (!issuedCode) {
      throw new Error('No client account exists for that email address.');
    }

    await persistMock(nextState);
    return issuedCode;
  }

  async function sendAdminDisbursement({ actorName, accountType, amount, category, description, notes, reference, userId }) {
    if (!ACCOUNT_TYPES.includes(accountType)) {
      throw new Error('Choose a valid account type.');
    }

    if (supabaseEnabled && bankState?.source === 'supabase') {
      const tx = await adminSendFunds({
        userId,
        accountType,
        amount: Number(amount),
        description,
        category,
        reference,
        notes,
      });
      await refresh();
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
        accountType,
        userId: tx.user_id,
        userName: bankState.users.find((user) => user.id === tx.user_id)?.name || '',
      };
    }

    const recipient = bankState.users.find((user) => user.id === userId && user.role === 'user');

    if (!recipient) {
      throw new Error('Select a valid recipient.');
    }

    const transaction = buildDisbursementTransaction({
      actorName,
      accountType,
      amount,
      category,
      description,
      notes,
      reference,
      user: recipient,
    });

    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.id !== recipient.id) {
          return user;
        }

        return {
          ...user,
          accounts: user.accounts.map((account) =>
            account.id === transaction.accountId
              ? { ...account, balance: transaction.balanceAfter }
              : account
          ),
          balanceHistory: sortByNewest([
            {
              id: `${transaction.id}-history`,
              label: `${transaction.accountType}: ${category} credit`,
              balance: transaction.balanceAfter,
              createdAt: transaction.createdAt,
            },
            ...user.balanceHistory,
          ]),
          transactions: sortByNewest([transaction, ...user.transactions]),
          updatedAt: new Date().toISOString(),
        };
      }),
      transactionLogs: sortByNewest([transaction, ...bankState.transactionLogs]),
    };

    await persistMock(nextState);
    return transaction;
  }

  // -----------------------------------------------------------------
  // KYC actions
  // -----------------------------------------------------------------

  async function submitKycDocument({ userId, docType, fileUri, fileName, mimeType }) {
    if (supabaseEnabled && bankState?.source === 'supabase') {
      await uploadKycDocument({ userId, docType, fileUri, fileName, mimeType });
      await refresh();
      return;
    }

    const docRecord = {
      id: `kyc-${Date.now()}`,
      docType,
      storagePath: fileUri,
      status: 'pending',
      uploadedAt: new Date().toISOString(),
    };

    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.id !== userId) return user;

        return {
          ...user,
          kyc: {
            ...user.kyc,
            status: 'pending',
            documents: [docRecord, ...(user.kyc.documents || [])],
          },
          updatedAt: new Date().toISOString(),
        };
      }),
    };

    await persistMock(nextState);
  }

  async function reviewKyc({ userId, status, notes, level }) {
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      throw new Error('Invalid KYC status.');
    }

    if (supabaseEnabled && bankState?.source === 'supabase') {
      await adminSetKyc({ userId, status, notes, level });
      await refresh();
      return;
    }

    const verifiedAt = status === 'verified' ? new Date().toISOString() : null;

    const nextState = {
      ...bankState,
      users: bankState.users.map((user) => {
        if (user.id !== userId) return user;

        return {
          ...user,
          kyc: {
            ...user.kyc,
            status,
            level: level || (status === 'verified' ? 'Tier 2' : user.kyc.level),
            verifiedAt,
            documents: (user.kyc.documents || []).map((doc) => ({
              ...doc,
              status,
              reviewerNotes: notes || null,
              reviewedAt: new Date().toISOString(),
            })),
          },
          updatedAt: new Date().toISOString(),
        };
      }),
    };

    await persistMock(nextState);
  }

  return (
    <UserContext.Provider
      value={{
        bankState,
        createUser,
        isReady,
        issueTemporaryAccessCode,
        refresh,
        reviewKyc,
        sendAdminDisbursement,
        submitKycDocument,
        toggleCardFrozen,
        toggleUserFrozen,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useBank() {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error('useBank must be used within UserProvider.');
  }

  return context;
}
