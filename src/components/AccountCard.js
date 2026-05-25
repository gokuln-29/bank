import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { formatCurrency, formatStatus } from '../utils/formatters';

const ACCOUNT_ACCENTS = {
  Savings: { icon: 'wallet-outline', tag: 'Savings' },
  Current: { icon: 'card-outline', tag: 'Current' },
  Offshore: { icon: 'globe-outline', tag: 'Offshore' },
};

export default function AccountCard({ account, delay = 0, onPress, ownerName }) {
  const { theme } = useTheme();
  const accent = ACCOUNT_ACCENTS[account.type] || ACCOUNT_ACCENTS.Current;
  const isFrozen = account.status === 'frozen';

  const Wrapper = onPress ? Pressable : View;

  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(320)}>
      <Wrapper onPress={onPress} style={({ pressed } = {}) => [{ opacity: pressed ? 0.85 : 1 }]}>
        <LinearGradient
          colors={theme.isDark ? [theme.colors.primaryAlt, theme.colors.primary] : [theme.colors.primary, theme.colors.primaryAlt]}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={styles.shell}
        >
          <View style={[styles.glass, { borderColor: theme.colors.glass }]}>
            <View style={styles.topRow}>
              <View style={[styles.tag, { backgroundColor: 'rgba(255,255,255,0.10)' }]}>
                <Ionicons color={theme.colors.accent} name={accent.icon} size={14} />
                <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>{accent.tag}</Text>
              </View>
              <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>{account.currency}</Text>
            </View>
            <Text style={[theme.typography.metric, styles.balanceValue]}>
              {formatCurrency(account.balance, account.currency)}
            </Text>
            <View style={styles.bottomRow}>
              <View style={{ flex: 1 }}>
                {ownerName ? (
                  <Text style={[theme.typography.caption, { color: 'rgba(255,255,255,0.72)' }]}>{ownerName}</Text>
                ) : null}
                <Text style={[theme.typography.bodyStrong, { color: '#FFFFFF', marginTop: 4 }]}>
                  {account.maskedNumber}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: isFrozen ? 'rgba(229,57,53,0.18)' : 'rgba(46,125,50,0.20)' }]}>
                <Text style={[theme.typography.caption, { color: isFrozen ? '#FF8A80' : '#A5D6A7' }]}>
                  {formatStatus(account.status)}
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </Wrapper>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  balanceValue: { color: '#FFFFFF', marginTop: 20 },
  bottomRow: { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'space-between', marginTop: 22 },
  glass: { borderRadius: 22, borderWidth: 1, padding: 22 },
  shell: { borderRadius: 24, overflow: 'hidden', padding: 1 },
  statusBadge: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  tag: { alignItems: 'center', borderRadius: 999, flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 4 },
  topRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
});
