import { useAuthActions } from '@convex-dev/auth/react';
import { useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import { ImagePlus, LogOut, Save } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { useToast } from '@/features/feedback/ToastProvider';
import type { PublicProfile } from '@/features/social/types';
import { pickImage, uploadImage, type PickedImage } from '@/features/social/uploadImage';
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  errorMessage,
  validateBio,
  validateDisplayName,
} from '@/features/social/validation';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function EditProfileScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="Edit profile" />
      <AuthGate message="Sign in to change your profile.">
        <EditProfileForm />
      </AuthGate>
    </Screen>
  );
}

function EditProfileForm() {
  const { colors } = useTheme();
  const profile = useQuery(api.users.current);

  if (profile === undefined) {
    return (
      <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
        Loading your profile…
      </Text>
    );
  }
  if (profile === null) {
    return (
      <Panel tone="muted">
        <Text accessibilityLiveRegion="polite" style={[typography.meta, { color: colors.textMuted }]}>
          Setting up your profile…
        </Text>
      </Panel>
    );
  }
  return <EditProfileFields key={profile.userId} profile={profile} />;
}

function EditProfileFields({ profile }: { profile: PublicProfile }) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { signOut } = useAuthActions();
  const updateProfile = useMutation(api.users.updateProfile);
  const generateUploadUrl = useMutation(api.social.generateUploadUrl);
  const registerUpload = useMutation(api.social.registerUpload);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const avatarPreview = picked
    ? { displayName: displayName || profile.displayName, handle: profile.handle, avatarUrl: picked.uri }
    : removeAvatar
      ? { displayName: displayName || profile.displayName, handle: profile.handle, avatarUrl: null }
      : { ...profile, displayName: displayName || profile.displayName };
  const hasPhoto = Boolean(picked) || (Boolean(profile.avatarUrl) && !removeAvatar);
  const dirty =
    displayName !== profile.displayName ||
    bio !== profile.bio ||
    picked !== null ||
    removeAvatar;

  const choosePhoto = async () => {
    if (busy) return;
    setError(null);
    try {
      const image = await pickImage([1, 1]);
      if (image) {
        setPicked(image);
        setRemoveAvatar(false);
      }
    } catch {
      setError('Could not open your photos. Try again.');
    }
  };

  const save = async () => {
    if (busy) return;
    const problem = validateDisplayName(displayName) ?? validateBio(bio);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let avatar: Id<'_storage'> | null | undefined;
      if (picked) {
        const uploadUrl = await generateUploadUrl({});
        const uploaded = (await uploadImage(picked, uploadUrl)) as Id<'_storage'>;
        await registerUpload({ storageId: uploaded });
        avatar = uploaded;
      } else if (removeAvatar) {
        avatar = null;
      }
      await updateProfile({ displayName: displayName.trim(), bio: bio.trim(), avatar });
      showToast({ message: 'Profile updated' });
      setPicked(null);
      setRemoveAvatar(false);
      if (router.canGoBack()) router.back();
      else router.replace(`/u/${encodeURIComponent(profile.handle)}`);
    } catch (caught) {
      setError(errorMessage(caught, 'Could not save your profile. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const logOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
      showToast({ message: 'Signed out' });
      router.replace('/social');
    } catch (caught) {
      setError(errorMessage(caught, 'Could not sign out. Try again.'));
      setBusy(false);
    }
  };

  return (
    <>
      <Panel style={styles.panel}>
        <View style={styles.photoRow}>
          <Avatar profile={avatarPreview} size={84} />
          <View style={styles.photoActions}>
            <Button
              label={hasPhoto ? 'Change photo' : 'Add photo'}
              icon={ImagePlus}
              variant="secondary"
              disabled={busy}
              onPress={() => void choosePhoto()}
              testID="edit-photo"
            />
            {hasPhoto ? (
              <Button
                label="Remove photo"
                variant="ghost"
                disabled={busy}
                onPress={() => {
                  setPicked(null);
                  setRemoveAvatar(Boolean(profile.avatarUrl));
                }}
                testID="edit-remove-photo"
              />
            ) : null}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[typography.metaStrong, { color: colors.text }]}>Username</Text>
          <Text style={[typography.body, { color: colors.text }]}>@{profile.handle}</Text>
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            Usernames cannot be changed yet.
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={[typography.metaStrong, { color: colors.text }]}>Display name</Text>
          <TextInput
            testID="edit-display-name"
            value={displayName}
            onChangeText={(text) => {
              setDisplayName(text);
              setError(null);
            }}
            maxLength={DISPLAY_NAME_MAX}
            editable={!busy}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Display name"
            style={[
              typography.body,
              styles.input,
              { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          />
        </View>

        <View style={styles.field}>
          <Text style={[typography.metaStrong, { color: colors.text }]}>Bio</Text>
          <TextInput
            testID="edit-bio"
            value={bio}
            onChangeText={(text) => {
              setBio(text);
              setError(null);
            }}
            maxLength={BIO_MAX}
            editable={!busy}
            multiline
            placeholder="Tell collectors about your collection."
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Bio"
            style={[
              typography.body,
              styles.input,
              styles.bioInput,
              { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          />
          <Text style={[typography.meta, styles.counter, { color: colors.textMuted }]}>
            {bio.length} / {BIO_MAX}
          </Text>
        </View>

        {error ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            testID="edit-error"
            style={[typography.meta, { color: colors.error }]}
          >
            {error}
          </Text>
        ) : null}

        <Button
          label={busy ? 'Saving…' : 'Save profile'}
          icon={Save}
          disabled={busy || !dirty}
          onPress={() => void save()}
          testID="edit-save"
        />
      </Panel>

      <Panel tone="muted" style={styles.signOutPanel}>
        <Text style={[typography.metaStrong, { color: colors.text }]}>
          Signed in as @{profile.handle}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          Signing out removes this account’s session from this device. Your local collection
          stays on this device.
        </Text>
        <Button
          label={busy ? 'Please wait…' : 'Sign out'}
          icon={LogOut}
          variant="secondary"
          disabled={busy}
          onPress={() => void logOut()}
          testID="edit-sign-out"
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  photoActions: {
    flex: 1,
    gap: spacing.xs,
  },
  field: {
    gap: spacing.xxs,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  bioInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  counter: {
    textAlign: 'right',
  },
  signOutPanel: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
});
