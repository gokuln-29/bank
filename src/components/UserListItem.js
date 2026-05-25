import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { formatCompactCurrency, formatStatus, getInitials } from '../utils/formatters';

function primaryAccount(accounts = []) {
  return accounts.find((account) => account.type !== 'Offshore') || accounts[0];
}

function totalAssets(accounts = []) {
  // Sum non-offshore accounts (those share a base currency).
  return accounts
    .filter((account) => account.type !== 'Offshore')
    .reduce((sum, account) => sum + Number(account.balance || 0), 0);
}

export default function UserListItem({ delay = 0, onPress, user }) {
  const { theme } = useTheme();
  const account = primaryAccount(user.accounts);
  const total = totalAssets(user.accounts);

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(280)}>
      <Pressable onPress={onPress}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
              shadowColor: theme.colors.shadow,
            },
          ]}
        >
          <View style={styles.identityRow}>
            <View style={[styles.avatar, { backgroundColor: theme.colors.goldSoft }]}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.accent }]}>{getInitials(user.name)}</Text>
            </View>
            <View style={styles.copyWrap}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{user.name}</Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {account ? `${account.type} • ${account.maskedNumber}` : 'No accounts'}
              </Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <View>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Onshore Assets</Text>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                {formatCompactCurrency(total, account?.currency || 'INR')}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: user.status === 'active' ? `${theme.colors.success}16` : `${theme.colors.error}16`,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color: user.status === 'active' ? theme.colors.success : theme.colors.error,
                    },
                  ]}
                >
                  {formatStatus(user.status)}
                </Text>
              </View>
              <Ionicons color={theme.colors.textMuted} name="chevron-forward-outline" size={18} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', borderRadius: 999, height: 48, justifyContent: 'center', width: 48 },
  container: { borderRadius: 20, borderWidth: 1, gap: 14, padding: 16, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 18 },
  copyWrap: { flex: 1, gap: 4 },
  identityRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  metaRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  statusPill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  statusRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
});
