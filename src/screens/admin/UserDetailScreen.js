import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AccountCard from '../../components/AccountCard';
import Button from '../../components/Button';
import Card from '../../components/Card';
import TransactionItem from '../../components/TransactionItem';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatCurrency, formatDate, formatPhone, formatStatus, sortByNewest } from '../../utils/formatters';

function totalByCurrency(accounts) {
  return accounts.reduce((totals, account) => {
    const key = account.currency || 'INR';
    totals[key] = (totals[key] || 0) + Number(account.balance || 0);
    return totals;
  }, {});
}

export default function UserDetailScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { bankState, toggleUserFrozen } = useBank();
  const client = bankState.users.find((user) => user.id === route.params?.userId);

  if (!client) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centered}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>Client not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const totals = totalByCurrency(client.accounts);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>{client.name}</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Comprehensive audit trail, profile details, and administrative controls.
          </Text>
        </View>

        <View style={styles.actionRow}>
          <Button
            fullWidth={false}
            onPress={() => navigation.navigate('AdminTabs', { screen: 'SendMoney', params: { preselectedUserId: client.id } })}
            size="sm"
            title="Push Funds"
            variant="gold"
          />
          <Button
            fullWidth={false}
            onPress={() => toggleUserFrozen(client.id)}
            size="sm"
            title={client.status === 'active' ? 'Freeze Account' : 'Unfreeze Account'}
            variant="secondary"
          />
        </View>

        <Card>
          <View style={styles.infoGrid}>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Email</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{client.email}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Phone</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{formatPhone(client.phone)}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Status</Text>
              <Text style={[theme.typography.bodyStrong, { color: client.status === 'active' ? theme.colors.success : theme.colors.error }]}>
                {formatStatus(client.status)}
              </Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Relationship Manager</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>{client.relationshipManager}</Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>KYC</Text>
              <Text style={[theme.typography.body, { color: theme.colors.text }]}>
                {formatStatus(client.kyc?.status)} • {client.kyc?.level}
              </Text>
            </View>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Combined Balance</Text>
              <View style={{ gap: 2 }}>
                {Object.entries(totals).map(([currency, amount]) => (
                  <Text key={currency} style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                    {formatCurrency(amount, currency)}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        </Card>

        <View style={styles.accountsList}>
          <Text style={[theme.typography.section, { color: theme.colors.text }]}>Accounts</Text>
          {client.accounts.map((account, index) => (
            <AccountCard account={account} delay={index * 60} key={account.id} ownerName={client.name} />
          ))}
        </View>

        <Card>
          <Text style={[theme.typography.section, { color: theme.colors.text }]}>Historical Balances</Text>
          <View style={styles.historyWrap}>
            {sortByNewest(client.balanceHistory).slice(0, 6).map((entry) => (
              <View key={entry.id} style={styles.historyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{entry.label}</Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{formatDate(entry.createdAt)}</Text>
                </View>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                  {formatCurrency(entry.balance, client.accounts[0]?.currency)}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.listWrap}>
          <Text style={[theme.typography.section, { color: theme.colors.text }]}>Recent Audit Trail</Text>
          {client.transactions.slice(0, 8).map((transaction, index) => (
            <TransactionItem
              delay={index * 40}
              key={transaction.id}
              subtitle={`${transaction.accountType || ''} • ${transaction.counterparty}`}
              transaction={transaction}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  accountsList: { gap: 14 },
  actionRow: { flexDirection: 'row', gap: 10 },
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  content: { gap: 18, padding: 24, paddingBottom: 36 },
  hero: { gap: 10 },
  historyRow: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  historyWrap: { gap: 14, marginTop: 14 },
  infoGrid: { gap: 14 },
  listWrap: { gap: 12 },
  screen: { flex: 1 },
});
