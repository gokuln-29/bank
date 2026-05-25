import { useDeferredValue, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import SkeletonLoader from '../../components/SkeletonLoader';
import UserListItem from '../../components/UserListItem';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatCompactCurrency } from '../../utils/formatters';

function isSameDay(value) {
  const currentDate = new Date();
  const candidate = new Date(value);

  return currentDate.toDateString() === candidate.toDateString();
}

export default function AdminDashboard({ navigation }) {
  const { theme } = useTheme();
  const { bankState } = useBank();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    const timer = setTimeout(() => setShowSkeleton(false), 420);
    return () => clearTimeout(timer);
  }, []);

  const clients = bankState.users.filter((item) => item.role === 'user');
  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredClients = clients.filter((client) => {
    if (!normalizedQuery) {
      return true;
    }

    return [client.name, client.email, client.status, client.relationshipManager]
      .join(' ')
      .toLowerCase()
      .includes(normalizedQuery);
  });
  // Sum base-currency (Savings + Current) assets — Offshore is in USD and not directly comparable.
  const totalAssets = clients.reduce((sum, client) => {
    const baseAccounts = client.accounts.filter((account) => account.type !== 'Offshore');
    return sum + baseAccounts.reduce((s, account) => s + Number(account.balance || 0), 0);
  }, 0);
  const activeUsers = clients.filter((client) => client.status === 'active').length;
  const pendingKyc = clients.filter((client) => client.kyc?.status === 'pending').length;
  const todayVolume = bankState.transactionLogs
    .filter((entry) => isSameDay(entry.createdAt))
    .reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}> 
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Admin Workspace</Text>
          <Text style={[theme.typography.hero, { color: theme.colors.text }]}>Welcome back, {user?.name.split(' ')[0]}</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Monitor global assets, freeze status, and live transaction volume from the treasury desk.</Text>
        </View>

        <View style={styles.actionRow}>
          <Button fullWidth={false} onPress={() => navigation.navigate('SendMoney')} size="sm" title="Send Money" variant="gold" />
          <Button fullWidth={false} onPress={() => navigation.navigate('AddUser')} size="sm" title="Onboard Client" variant="secondary" />
          <Button fullWidth={false} onPress={() => navigation.navigate('Kyc')} size="sm" title={`KYC Queue${pendingKyc ? ` (${pendingKyc})` : ''}`} variant="secondary" />
        </View>

        {showSkeleton ? (
          <View style={styles.skeletonWrap}>
            <SkeletonLoader height={104} />
            <SkeletonLoader height={104} />
            <SkeletonLoader height={104} />
          </View>
        ) : (
          <View style={styles.metricsWrap}>
            <Card style={{ flex: 1 }}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Onshore Assets (Savings + Current)</Text>
              <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 10 }]}>{formatCompactCurrency(totalAssets)}</Text>
            </Card>
            <View style={styles.metricsRow}>
              <Card style={{ flex: 1 }}>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Active Users</Text>
                <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 10 }]}>{activeUsers}</Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Pending KYC</Text>
                <Text style={[theme.typography.metric, { color: pendingKyc ? theme.colors.warning : theme.colors.text, marginTop: 10 }]}>{pendingKyc}</Text>
              </Card>
              <Card style={{ flex: 1 }}>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Today's Volume</Text>
                <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 10 }]}>{formatCompactCurrency(todayVolume)}</Text>
              </Card>
            </View>
          </View>
        )}

        <Input icon="search-outline" onChangeText={setQuery} placeholder="Search by client, email, or RM" value={query} />

        <View style={styles.listWrap}>
          {showSkeleton
            ? Array.from({ length: 4 }).map((_, index) => <SkeletonLoader key={index} height={96} />)
            : filteredClients.map((client, index) => (
                <UserListItem key={client.id} delay={index * 50} onPress={() => navigation.navigate('UserDetail', { userId: client.id })} user={client} />
              ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  content: {
    gap: 18,
    padding: 24,
    paddingBottom: 36,
  },
  hero: {
    gap: 10,
  },
  listWrap: {
    gap: 12,
  },
  metricsWrap: {
    gap: 12,
  },
  screen: {
    flex: 1,
  },
  skeletonWrap: {
    gap: 12,
  },
});
