import { useDeferredValue, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import TransactionItem from '../../components/TransactionItem';
import { useAuth } from '../../context/AuthContext';
import { ACCOUNT_TYPES } from '../../services/mockApi';
import { useTheme } from '../../theme/ThemeContext';

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'credit', label: 'Credits' },
  { key: 'debit', label: 'Debits' },
];

export default function TransactionsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [typeFilter, setTypeFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  if (!user) {
    return null;
  }

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredTransactions = user.transactions.filter((transaction) => {
    if (typeFilter !== 'all' && transaction.type !== typeFilter) return false;
    if (accountFilter !== 'all' && transaction.accountType !== accountFilter) return false;

    if (!normalizedQuery) return true;

    return [transaction.description, transaction.reference, transaction.counterparty, transaction.category, transaction.notes]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery);
  });

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Transactions</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Search and filter activity across your Savings, Current, and Offshore accounts.
          </Text>
        </View>

        <Input icon="search-outline" onChangeText={setQuery} placeholder="Search by reference, desk, or description" value={query} />

        <View style={styles.filterGroup}>
          <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Direction</Text>
          <View style={styles.filterRow}>
            {TYPE_FILTERS.map((option) => (
              <Button
                fullWidth={false}
                key={option.key}
                onPress={() => setTypeFilter(option.key)}
                size="sm"
                title={option.label}
                variant={typeFilter === option.key ? 'gold' : 'secondary'}
              />
            ))}
          </View>
        </View>

        <View style={styles.filterGroup}>
          <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Account</Text>
          <View style={styles.filterRow}>
            <Button fullWidth={false} onPress={() => setAccountFilter('all')} size="sm" title="All accounts" variant={accountFilter === 'all' ? 'gold' : 'secondary'} />
            {ACCOUNT_TYPES.map((option) => (
              <Button
                fullWidth={false}
                key={option}
                onPress={() => setAccountFilter(option)}
                size="sm"
                title={option}
                variant={accountFilter === option ? 'gold' : 'secondary'}
              />
            ))}
          </View>
        </View>

        <View style={styles.listWrap}>
          {filteredTransactions.length ? (
            filteredTransactions.map((transaction, index) => (
              <TransactionItem
                delay={index * 40}
                key={transaction.id}
                subtitle={`${transaction.accountType || ''} • ${transaction.counterparty}`}
                transaction={transaction}
              />
            ))
          ) : (
            <Card>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>No transactions found</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 8 }]}>
                Adjust the search term or switch filters to widen the results.
              </Text>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, padding: 24, paddingBottom: 36 },
  filterGroup: { gap: 8 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hero: { gap: 10 },
  listWrap: { gap: 12 },
  screen: { flex: 1 },
});
