import { useMutation, useQuery } from 'convex/react';
import { ImagePlus, Send, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';

import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Avatar } from '@/components/social/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { api, type Id } from '@/features/social/convexApi';
import { AuthGate } from '@/features/social/AuthGate';
import { goBackOrSocial } from '@/features/social/navigation';
import { pickImage, uploadImage, type PickedImage } from '@/features/social/uploadImage';
import { errorMessage, POST_MAX, validatePost } from '@/features/social/validation';
import { useToast } from '@/features/feedback/ToastProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

export default function ComposeScreen() {
  return (
    <Screen padBottom>
      <DetailHeader title="New post" />
      <AuthGate message="Sign in to write a post.">
        <Composer />
      </AuthGate>
    </Screen>
  );
}

function Composer() {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const profile = useQuery(api.users.current);
  const createPost = useMutation(api.social.createPost);
  const generateUploadUrl = useMutation(api.social.generateUploadUrl);
  const registerUpload = useMutation(api.social.registerUpload);
  const [body, setBody] = useState('');
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const addPhoto = async () => {
    if (busy) return;
    setError(null);
    try {
      const image = await pickImage([4, 3]);
      if (image) setPicked(image);
    } catch {
      setError('Could not open your photos. Try again.');
    }
  };

  const submit = async () => {
    if (busy) return;
    const problem = validatePost(body, picked !== null);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      let image: Id<'_storage'> | undefined;
      if (picked) {
        const uploadUrl = await generateUploadUrl({});
        const uploaded = (await uploadImage(picked, uploadUrl)) as Id<'_storage'>;
        await registerUpload({ storageId: uploaded });
        image = uploaded;
      }
      await createPost({ body: body.trim(), image });
      showToast({ message: 'Post shared' });
      goBackOrSocial();
    } catch (caught) {
      setError(errorMessage(caught, 'Could not share the post. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {profile ? (
        <View style={styles.identity}>
          <Avatar profile={profile} size={40} />
          <View style={styles.identityText}>
            <Text numberOfLines={1} style={[typography.bodyStrong, { color: colors.text }]}>
              {profile.displayName}
            </Text>
            <Text numberOfLines={1} style={[typography.meta, { color: colors.textMuted }]}>
              @{profile.handle}
            </Text>
          </View>
        </View>
      ) : null}

      <TextInput
        testID="compose-body"
        value={body}
        onChangeText={(text) => {
          setBody(text);
          setError(null);
        }}
        placeholder="Share a photo or say something…"
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={POST_MAX}
        editable={!busy}
        textAlignVertical="top"
        accessibilityLabel="Post text"
        style={[
          typography.body,
          styles.input,
          { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      />
      <Text style={[typography.meta, styles.counter, { color: colors.textMuted }]}>
        {body.length} / {POST_MAX}
      </Text>

      {picked ? (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: picked.uri }}
            accessibilityRole="image"
            accessibilityLabel="Selected photo"
            resizeMode="cover"
            style={[styles.preview, { backgroundColor: colors.placeholderFill }]}
          />
          <Button
            label="Remove photo"
            icon={X}
            variant="ghost"
            disabled={busy}
            onPress={() => setPicked(null)}
            testID="compose-remove-photo"
          />
        </View>
      ) : null}

      <Button
        label={picked ? 'Change photo' : 'Add photo'}
        icon={ImagePlus}
        variant="secondary"
        disabled={busy}
        onPress={() => void addPhoto()}
        testID="compose-add-photo"
        accessibilityHint="Opens your photo library to add one picture to this post"
      />

      {error ? (
        <Panel tone="muted" style={styles.errorPanel}>
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            testID="compose-error"
            style={[typography.meta, { color: colors.error }]}
          >
            {error}
          </Text>
        </Panel>
      ) : null}

      <View style={styles.submit}>
        <Button
          label={busy ? 'Posting…' : 'Post'}
          icon={Send}
          disabled={busy || (body.trim().length === 0 && picked === null)}
          onPress={() => void submit()}
          testID="compose-submit"
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  identityText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderRadius: radius.panel,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  counter: {
    textAlign: 'right',
    marginTop: spacing.xxs,
    marginBottom: spacing.sm,
  },
  previewWrap: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  preview: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.cardImage,
  },
  errorPanel: {
    marginTop: spacing.sm,
  },
  submit: {
    marginTop: spacing.md,
  },
});
