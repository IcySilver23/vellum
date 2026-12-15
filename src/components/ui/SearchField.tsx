import { Search, X } from 'lucide-react-native';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

interface SearchFieldProps {
  value: string;
  onChangeText?(text: string): void;
  onSubmit?(): void;
  placeholder?: string;
  autoFocus?: boolean;
  onPress?(): void;
  testID?: string;
  accessibilityLabel?: string;
}

export function SearchField({
  value,
  onChangeText,
  onSubmit,
  placeholder = 'Search codes, cards, sets, characters',
  autoFocus = false,
  onPress,
  testID,
  accessibilityLabel,
}: SearchFieldProps) {
  const { colors } = useTheme();

  const body = (
    <View
      style={[
        styles.field,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Search size={18} color={colors.textMuted} strokeWidth={2} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        autoFocus={autoFocus}
        returnKeyType="search"
        accessibilityLabel={accessibilityLabel ?? placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        style={[typography.body, styles.input, { color: colors.text }]}
      />
      {value.length > 0 && onChangeText ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          onPress={() => onChangeText('')}
          style={styles.clear}
        >
          <X size={16} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel={accessibilityLabel ?? placeholder}
      accessibilityHint="Opens the search screen"
      onPress={onPress}
    >
      <View pointerEvents="none">{body}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  input: {
    flex: 1,
    // Without this the placeholder's own width sets the input's minimum, and at
    // a large text size the field grows past the screen instead of clipping it.
    minWidth: 0,
    paddingVertical: spacing.xs,
  },
  clear: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
