import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function TransactionItem({ delay = 0, subtitle, transaction }) {
  const { theme } = useTheme();
  const isCredit = transaction.type === 'credit';

  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(280)}>
      <View
        style={[
          styles.row,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
            shadowColor: theme.colors.shadow,
          },
        ]}
      >
        <View style={styles.leftBlock}>
          <View
            style={[
              styles.iconWrap,
              {
                backgroundColor: isCredit ? `${theme.colors.success}16` : `${theme.colors.error}16`,
              },
            ]}
          >
            <Ionicons
              color={isCredit ? theme.colors.success : theme.colors.error}
              name={isCredit ? 'arrow-down-outline' : 'arrow-up-outline'}
              size={18}
            />
          </View>
          <View style={styles.copyWrap}>
            <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.text }]}> 
              {transaction.description}
            </Text>
            <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textMuted }]}> 
              {subtitle || `${transaction.counterparty} • ${transaction.reference}`}
            </Text>
          </View>
        </View>
        <View style={styles.rightBlock}>
          <Text
            style={[
              theme.typography.bodyStrong,
              {
                color: isCredit ? theme.colors.success : theme.colors.error,
              },
            ]}
          >
            {`${isCredit ? '+' : '-'}${formatCurrency(transaction.amount, transaction.currency)}`}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}> 
            {formatDateTime(transaction.createdAt)}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  copyWrap: {
    flex: 1,
    gap: 4,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  leftBlock: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  rightBlock: {
    alignItems: 'flex-end',
    gap: 4,
  },
  row: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    padding: 16,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 18,
  },
});
