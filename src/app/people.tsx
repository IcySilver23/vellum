import { useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { SearchField } from '@/components/ui/SearchField';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { useToast } from '@/features/feedback/ToastProvider';
import type { PersonSummary } from '@/features/social/types';
import { errorMessage } from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { minTarget, radius, spacing, typography } from '@/theme/tokens';

export default function PeopleScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Find people" subtitle="Follow collectors to fill your feed" />
      <AuthGate message="Sign in to find and follow collectors.">
        <PeopleList />
      </AuthGate>
    </Screen>
  );
}

function PeopleList() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const results = useQuery(api.users.people, { search: search.trim() || undefined });
  const followUser = useMutation(api.users.follow);
  const unfollowUser = useMutation(api.users.unfollow);
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleFollow = async (person: PersonSummary) => {
    if (busyId) return;
    setBusyId(person.userId);
    try {
      if (person.isFollowing) {
        await unfollowUser({ userId: person.userId as Id<'users'> });
      } else {
        await followUser({ userId: person.userId as Id<'users'> });
      }
    } catch (error) {
      showToast({ message: errorMessage(error, 'Could not update the follow. Try again.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name or username"
        accessibilityLabel="Search collectors"
        testID="people-search"
      />

      {results === undefined ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.meta, styles.status, { color: colors.textMuted }]}
        >
          Loading collectors…
        </Text>
      ) : results.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No collectors found"
          message={
            search.trim()
              ? 'No collector matches that search.'
              : 'No other collectors have joined yet. Invite a friend to create an account.'
          }
        />
      ) : (
        <View style={styles.list}>
          {results.map((person) => {
            const busy = busyId === person.userId;
            return (
              <Panel key={person.userId} style={styles.rowPanel}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${person.displayName}'s profile`}
                    onPress={() => router.push(`/u/${encodeURIComponent(person.handle)}`)}
                    style={({ pressed }) => [styles.rowMain, { opacity: pressed ? 0.75 : 1 }]}
                  >
                    <Avatar profile={person} size={40} />
                    <View style={styles.rowText}>
                      <Text
                        numberOfLines={1}
                        style={[typography.bodyStrong, { color: colors.text }]}
                      >
                        {person.displayName}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[typography.meta, { color: colors.textMuted }]}
                      >
                        @{person.handle}
                        {person.followsYou ? ' · Follows you' : ''}
                      </Text>
                      {person.bio.length > 0 ? (
                        <Text
                          numberOfLines={2}
                          style={[typography.meta, { color: colors.textMuted }]}
                        >
                          {person.bio}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      person.isFollowing
                        ? `Unfollow ${person.displayName}`
                        : `Follow ${person.displayName}`
                    }
                    accessibilityState={{ selected: person.isFollowing, disabled: busy }}
                    disabled={busy}
                    onPress={() => void toggleFollow(person)}
                    style={({ pressed }) => [
                      styles.followButton,
                      {
                        backgroundColor: person.isFollowing ? colors.surface : colors.primaryAction,
                        borderColor: person.isFollowing ? colors.border : colors.primaryAction,
                        opacity: busy ? 0.5 : pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.metaStrong,
                        { color: person.isFollowing ? colors.text : colors.onPrimary },
                      ]}
                    >
                      {person.isFollowing ? 'Following' : 'Follow'}
                    </Text>
                  </Pressable>
                </View>
              </Panel>
            );
          })}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  status: {
    marginTop: spacing.sm,
  },
  list: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  rowPanel: {
    padding: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 0,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  followButton: {
    minHeight: minTarget,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
