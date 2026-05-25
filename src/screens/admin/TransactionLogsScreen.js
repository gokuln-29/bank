import { useDeferredValue, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import TransactionItem from '../../components/TransactionItem';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatCompactCurrency } from '../../utils/formatters';

function isSameDay(value) {
  const currentDate = new Date();
  const candidate = new Date(value);

  return currentDate.toDateString() === candidate.toDateString();
}

export default function TransactionLogsScreen() {
  const { theme } = useTheme();
  const { bankState } = useBank();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredLogs = bankState.transactionLogs.filter((entry) => {
    if (filter === 'credit' && entry.type !== 'credit') {
      return false;
    }

    if (filter === 'debit' && entry.type !== 'debit') {
      return false;
    }

    if (filter === 'high' && entry.amount < 500000) {
      return false;
    }

    if (filter === 'today' && !isSameDay(entry.createdAt)) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return [entry.userName, entry.reference, entry.description, entry.counterparty, entry.category]
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery);
  });

  const highlightedVolume = filteredLogs.reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}> 
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Transaction Logs</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Centralized ledger filtering by sender or receiver context, date sensitivity, and transaction size.</Text>
        </View>

        <Card>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Filtered Volume</Text>
          <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 10 }]}>{formatCompactCurrency(highlightedVolume)}</Text>
        </Card>

        <Input icon="search-outline" onChangeText={setQuery} placeholder="Search client, reference, or counterparty" value={query} />

        <View style={styles.filterRow}>
          <Button fullWidth={false} onPress={() => setFilter('all')} size="sm" title="All" variant={filter === 'all' ? 'gold' : 'secondary'} />
          <Button fullWidth={false} onPress={() => setFilter('credit')} size="sm" title="Credits" variant={filter === 'credit' ? 'gold' : 'secondary'} />
          <Button fullWidth={false} onPress={() => setFilter('debit')} size="sm" title="Debits" variant={filter === 'debit' ? 'gold' : 'secondary'} />
          <Button fullWidth={false} onPress={() => setFilter('high')} size="sm" title="High Value" variant={filter === 'high' ? 'gold' : 'secondary'} />
          <Button fullWidth={false} onPress={() => setFilter('today')} size="sm" title="Today" variant={filter === 'today' ? 'gold' : 'secondary'} />
        </View>

        <View style={styles.listWrap}>
          {filteredLogs.length ? (
            filteredLogs.map((entry, index) => (
              <TransactionItem key={entry.id} delay={index * 30} subtitle={`${entry.userName} • ${entry.category}`} transaction={entry} />
            ))
          ) : (
            <Card>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>No ledger matches</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 8 }]}>Try a wider filter or a less specific search phrase.</Text>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    padding: 24,
    paddingBottom: 36,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hero: {
    gap: 10,
  },
  listWrap: {
    gap: 12,
  },
  screen: {
    flex: 1,
  },
});
