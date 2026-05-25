import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import AccountCard from '../../components/AccountCard';
import Button from '../../components/Button';
import Card from '../../components/Card';
import TransactionItem from '../../components/TransactionItem';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatCurrency, getGreeting, getInitials } from '../../utils/formatters';

function QuickAction({ disabled = false, icon, label, onPress }) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(disabled ? 0.58 : 1, { duration: 140 }),
    transform: [{ scale: withTiming(scale.value, { duration: 120 }) }],
  }));

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        scale.value = 0.98;
      }}
      onPressOut={() => {
        scale.value = 1;
      }}
      style={styles.quickActionCell}
    >
      <Animated.View
        entering={FadeInDown.duration(300)}
        style={[
          styles.quickAction,
          animatedStyle,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
            shadowColor: theme.colors.shadow,
          },
        ]}
      >
        <View style={[styles.quickActionIcon, { backgroundColor: theme.colors.goldSoft }]}>
          <Ionicons color={theme.colors.accent} name={icon} size={18} />
        </View>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function KycBanner({ kyc, onPress }) {
  const { theme } = useTheme();
  const palette = {
    verified: { bg: `${theme.colors.success}12`, fg: theme.colors.success, icon: 'shield-checkmark', label: 'KYC Verified', hint: `Tier ${kyc.level || ''} access unlocked` },
    pending:  { bg: `${theme.colors.warning}12`, fg: theme.colors.warning, icon: 'time-outline',     label: 'KYC Pending',  hint: 'Upload documents to unlock full transfer limits' },
    rejected: { bg: `${theme.colors.error}12`,   fg: theme.colors.error,   icon: 'close-circle-outline', label: 'KYC Rejected', hint: 'Re-submit documents to restore your access' },
  }[kyc.status] || { bg: theme.colors.cardMuted, fg: theme.colors.textMuted, icon: 'help-circle-outline', label: 'KYC Unknown', hint: 'Tap to begin verification' };

  return (
    <Pressable onPress={onPress}>
      <View style={[styles.kycBanner, { backgroundColor: palette.bg, borderColor: theme.colors.border }]}>
        <View style={[styles.kycIcon, { backgroundColor: `${palette.fg}22` }]}>
          <Ionicons color={palette.fg} name={palette.icon} size={20} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[theme.typography.bodyStrong, { color: palette.fg }]}>{palette.label}</Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{palette.hint}</Text>
        </View>
        <Ionicons color={palette.fg} name="chevron-forward" size={18} />
      </View>
    </Pressable>
  );
}

function TotalBalanceCard({ totals, ownerName }) {
  const { theme } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const entries = Object.entries(totals);

  return (
    <Animated.View entering={FadeInUp.duration(360)}>
      <LinearGradient
        colors={theme.isDark ? [theme.colors.primaryAlt, theme.colors.primary] : [theme.colors.primary, theme.colors.primaryAlt]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.totalShell}
      >
        <View style={[styles.totalGlass, { borderColor: theme.colors.glass }]}>
          <View style={styles.totalTopRow}>
            <View>
              <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>Total portfolio</Text>
              <Text style={[theme.typography.label, { color: theme.colors.accent, marginTop: 6 }]}>{ownerName}</Text>
            </View>
            <Pressable hitSlop={12} onPress={() => setIsVisible((current) => !current)}>
              <Ionicons color="#FFFFFF" name={isVisible ? 'eye-off-outline' : 'eye-outline'} size={20} />
            </Pressable>
          </View>
          <View style={styles.totalsList}>
            {entries.map(([currency, amount]) => (
              <Text key={currency} style={[theme.typography.metric, styles.totalValue]}>
                {isVisible ? formatCurrency(amount, currency) : '••••••••'}
              </Text>
            ))}
          </View>
          <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)', marginTop: 18 }]}>
            Across Savings, Current, and Offshore accounts
          </Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { refresh } = useBank();
  const [refreshing, setRefreshing] = useState(false);

  if (!user) {
    return null;
  }

  const totals = useMemo(() => {
    return user.accounts.reduce((acc, account) => {
      const key = account.currency || 'INR';
      acc[key] = (acc[key] || 0) + Number(account.balance || 0);
      return acc;
    }, {});
  }, [user.accounts]);

  async function handleRefresh() {
    setRefreshing(true);
    await Promise.all([refresh(), new Promise((resolve) => setTimeout(resolve, 650))]);
    setRefreshing(false);
  }

  function info(title, message) {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  }

  function handleQuickAction(action) {
    if (action === 'Send' && user.status === 'frozen') {
      info('Account frozen', 'Transfers are locked until Lombard Odier administration reactivates this account.');
      return;
    }

    if (action === 'Send') {
      info('Advisor-assisted transfer', 'Premium transfers are initiated by the admin treasury workspace in this banking model.');
      return;
    }

    if (action === 'Request') {
      info('Request recorded', 'Your relationship manager has been notified.');
      return;
    }

    if (action === 'Statements') {
      navigation.navigate('Transactions');
      return;
    }

    navigation.navigate('Accounts');
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl colors={[theme.colors.accent]} refreshing={refreshing} tintColor={theme.colors.accent} onRefresh={handleRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroRow}>
          <View style={styles.hero}>
            <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Client Workspace</Text>
            <Text style={[theme.typography.hero, { color: theme.colors.text }]}>
              {getGreeting()}, {user.name.split(' ')[0]}
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
              Your portfolio, KYC status, and recent activity at a glance.
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Open profile"
            onPress={() => navigation.navigate('Profile')}
            style={({ pressed }) => [
              styles.profileButton,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View style={[styles.profileAvatar, { backgroundColor: theme.colors.goldSoft, borderColor: theme.colors.accent }]}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.accent }]}>{getInitials(user.name)}</Text>
            </View>
            {user.kyc?.status === 'verified' ? (
              <View style={[styles.profileBadge, { backgroundColor: theme.colors.success, borderColor: theme.colors.card }]}>
                <Ionicons color="#FFFFFF" name="checkmark" size={10} />
              </View>
            ) : (
              <View style={[styles.profileBadge, { backgroundColor: theme.colors.warning, borderColor: theme.colors.card }]}>
                <Ionicons color="#FFFFFF" name="alert" size={10} />
              </View>
            )}
          </Pressable>
        </View>

        {user.status === 'frozen' ? (
          <Card style={{ backgroundColor: `${theme.colors.error}10` }}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.error }]}>Account status: Frozen</Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 8 }]}>
              Transfers are disabled until your relationship manager restores account activity.
            </Text>
          </Card>
        ) : null}

        <TotalBalanceCard totals={totals} ownerName={user.name} />

        <KycBanner kyc={user.kyc} onPress={() => navigation.navigate('Kyc')} />

        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeader}>
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>Your accounts</Text>
            <Button fullWidth={false} onPress={() => navigation.navigate('Accounts')} size="sm" title="Manage" variant="ghost" />
          </View>
          <View style={styles.accountList}>
            {user.accounts.map((account, index) => (
              <AccountCard account={account} delay={index * 60} key={account.id} ownerName={user.name} />
            ))}
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={[theme.typography.section, { color: theme.colors.text }]}>Quick Actions</Text>
          <View style={styles.quickGrid}>
            <QuickAction disabled={user.status === 'frozen'} icon="paper-plane-outline" label="Send" onPress={() => handleQuickAction('Send')} />
            <QuickAction icon="download-outline" label="Request" onPress={() => handleQuickAction('Request')} />
            <QuickAction icon="document-text-outline" label="Statements" onPress={() => handleQuickAction('Statements')} />
            <QuickAction icon="wallet-outline" label="Accounts" onPress={() => handleQuickAction('Accounts')} />
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeader}>
            <Text style={[theme.typography.section, { color: theme.colors.text }]}>Recent Activity</Text>
            <Button fullWidth={false} onPress={() => navigation.navigate('Transactions')} size="sm" title="View all" variant="ghost" />
          </View>
          {user.transactions.length ? (
            user.transactions.slice(0, 5).map((transaction, index) => (
              <TransactionItem key={transaction.id} delay={index * 60} subtitle={`${transaction.accountType} • ${transaction.counterparty}`} transaction={transaction} />
            ))
          ) : (
            <Card>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>No activity yet</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 6 }]}>
                Transfers from your relationship manager appear here as they happen.
              </Text>
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  accountList: { gap: 12 },
  content: { gap: 22, padding: 24, paddingBottom: 36 },
  hero: { flex: 1, gap: 10 },
  heroRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 14 },
  kycBanner: { alignItems: 'center', borderRadius: 18, borderWidth: 1, flexDirection: 'row', gap: 14, padding: 14 },
  kycIcon: { alignItems: 'center', borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
  profileAvatar: { alignItems: 'center', borderRadius: 999, borderWidth: 2, height: 44, justifyContent: 'center', width: 44 },
  profileBadge: { alignItems: 'center', borderRadius: 999, borderWidth: 2, bottom: 4, height: 18, justifyContent: 'center', position: 'absolute', right: 4, width: 18 },
  profileButton: { alignItems: 'center', borderRadius: 999, borderWidth: 1, height: 56, justifyContent: 'center', position: 'relative', width: 56 },
  quickAction: { borderRadius: 20, borderWidth: 1, gap: 14, minHeight: 110, padding: 16, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 1, shadowRadius: 18 },
  quickActionCell: { width: '48%' },
  quickActionIcon: { alignItems: 'center', borderRadius: 999, height: 38, justifyContent: 'center', width: 38 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  screen: { flex: 1 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  sectionWrap: { gap: 16 },
  totalGlass: { borderRadius: 26, borderWidth: 1, padding: 24 },
  totalShell: { borderRadius: 28, overflow: 'hidden', padding: 1 },
  totalTopRow: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' },
  totalValue: { color: '#FFFFFF' },
  totalsList: { gap: 8, marginTop: 20 },
});
