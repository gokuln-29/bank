import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { Alert, Dimensions, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import AccountCard from '../../components/AccountCard';
import Button from '../../components/Button';
import Card from '../../components/Card';
import TransactionItem from '../../components/TransactionItem';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatCurrency, formatStatus } from '../../utils/formatters';

const screenWidth = Dimensions.get('window').width;
const cardWidth = Math.min(screenWidth, 720) - 48;

function totalByCurrency(accounts) {
  return accounts.reduce((totals, account) => {
    const key = account.currency || 'INR';
    totals[key] = (totals[key] || 0) + Number(account.balance || 0);
    return totals;
  }, {});
}

export default function AccountsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { toggleCardFrozen } = useBank();
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [mutatingCardId, setMutatingCardId] = useState('');

  if (!user) {
    return null;
  }

  const totals = useMemo(() => totalByCurrency(user.accounts), [user.accounts]);
  const selectedAccount = user.accounts.find((account) => account.id === selectedAccountId) || user.accounts[0];
  const selectedAccountTransactions = user.transactions.filter((tx) => tx.accountId === selectedAccount?.id);

  async function handleToggleCard(card) {
    if (user.status === 'frozen') {
      const message = 'Card controls are locked while the full account is frozen.';
      if (Platform.OS === 'web') window.alert(message);
      else Alert.alert('Account frozen', message);
      return;
    }

    try {
      setMutatingCardId(card.id);
      await toggleCardFrozen(user.id, card.id);
    } finally {
      setMutatingCardId('');
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Accounts</Text>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Your portfolio</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Savings, Current, and Offshore accounts at a glance. Tap an account to view its statement.
          </Text>
        </View>

        <Card>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Combined balance</Text>
          <View style={styles.totalsWrap}>
            {Object.entries(totals).map(([currency, amount]) => (
              <View key={currency} style={styles.totalRow}>
                <Text style={[theme.typography.metric, { color: theme.colors.text }]}>
                  {formatCurrency(amount, currency)}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{currency}</Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.accountList}>
          {user.accounts.map((account, index) => (
            <AccountCard
              account={account}
              delay={index * 60}
              key={account.id}
              onPress={() => setSelectedAccountId(account.id)}
              ownerName={user.name}
            />
          ))}
        </View>

        <Card delay={120}>
          <View style={styles.sectionHeader}>
            <Ionicons color={theme.colors.accent} name="receipt-outline" size={18} />
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>
              {selectedAccount?.type} statement
            </Text>
          </View>
          {selectedAccountTransactions.length ? (
            selectedAccountTransactions.slice(0, 6).map((transaction, index) => (
              <TransactionItem key={transaction.id} delay={index * 40} transaction={transaction} />
            ))
          ) : (
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 12 }]}>
              No transactions yet for this account.
            </Text>
          )}
        </Card>

        {user.cards?.length ? (
          <Animated.View entering={FadeInDown.delay(200).duration(340)} style={styles.sectionWrap}>
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>Cards on file</Text>
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} snapToInterval={cardWidth + 16}>
              <View style={styles.carouselTrack}>
                {user.cards.map((card, index) => (
                  <Animated.View entering={FadeInDown.delay(index * 80).duration(320)} key={card.id} style={{ width: cardWidth }}>
                    <LinearGradient
                      colors={theme.isDark ? [theme.colors.primaryAlt, theme.colors.primary] : [theme.colors.primary, theme.colors.primaryAlt]}
                      end={{ x: 1, y: 1 }}
                      start={{ x: 0, y: 0 }}
                      style={styles.cardShell}
                    >
                      <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>{card.brand}</Text>
                      <Text style={[theme.typography.title, { color: '#FFFFFF', marginTop: 24 }]}>{card.name}</Text>
                      <Text style={[theme.typography.bodyStrong, { color: '#FFFFFF', marginTop: 10 }]}>{card.maskedNumber}</Text>
                      <View style={styles.cardMeta}>
                        <View>
                          <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>Limit</Text>
                          <Text style={[theme.typography.bodyStrong, { color: '#FFFFFF' }]}>
                            {formatCurrency(card.spendingLimit, card.currency)}
                          </Text>
                        </View>
                        <View>
                          <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>Status</Text>
                          <Text style={[theme.typography.bodyStrong, { color: theme.colors.accent }]}>
                            {formatStatus(card.status)}
                          </Text>
                        </View>
                        <View>
                          <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>Expiry</Text>
                          <Text style={[theme.typography.bodyStrong, { color: '#FFFFFF' }]}>{card.expiry}</Text>
                        </View>
                      </View>
                    </LinearGradient>
                    <Card style={{ marginTop: 14 }}>
                      <Text style={[theme.typography.body, { color: theme.colors.textMuted, marginBottom: 14 }]}>
                        Freeze or restore this card instantly without leaving the secure workspace.
                      </Text>
                      <Button
                        loading={mutatingCardId === card.id}
                        onPress={() => handleToggleCard(card)}
                        title={card.status === 'active' ? 'Freeze Card' : 'Unfreeze Card'}
                        variant={card.status === 'active' ? 'secondary' : 'gold'}
                      />
                    </Card>
                  </Animated.View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  accountList: { gap: 14 },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 28 },
  cardShell: { borderRadius: 28, minHeight: 200, padding: 22 },
  carouselTrack: { flexDirection: 'row', gap: 16 },
  content: { gap: 22, padding: 24, paddingBottom: 36 },
  hero: { gap: 10 },
  screen: { flex: 1 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', gap: 10, marginBottom: 14 },
  sectionWrap: { gap: 14 },
  totalRow: { alignItems: 'flex-end', flexDirection: 'row', gap: 10, justifyContent: 'space-between' },
  totalsWrap: { gap: 8, marginTop: 10 },
});
