import { useCallback, useEffect, useId, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type ImageURISource,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ArtworkPlaceholder } from '@/components/catalog/ArtworkPlaceholder';
import { photoCornerRadius } from '@/components/catalog/photoCorner';
import { Shimmer } from '@/components/ui/Shimmer';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/theme/ThemeProvider';
import { rarityDots } from '@/theme/tokens';

export type FlipSide = 'front' | 'back';

/** A press without a drag still turns the card; a drag turns it that way. */
const TAP_SLOP = 5;
/** How far the card leans when the pointer sits at the edge of its frame. */
const TILT_X = 6;
const TILT_Y = 10;
const TURN_MS = 200;
const LIFT = 1.03;
/** How far the glare slides over the card as the pointer leans it. */
const GLARE_DRIFT_X = 24;
const GLARE_DRIFT_Y = 16;
/**
 * The foil's stops are our own tier pastels, not a copy of another app's holo
 * gradient. The card sits on a fixed dark scrim in both themes, so these keep
 * one set of opacities instead of changing with the app theme.
 */
const FOIL_STOPS = [
  { color: rarityDots[3], opacity: 0.1 },
  { color: rarityDots[2], opacity: 0.085 },
  { color: rarityDots[4], opacity: 0.065 },
  { color: rarityDots[3], opacity: 0.045 },
] as const;
/** The glare is raking light, so it rests off-centre and slides with the lean. */
const GLARE_OPACITY = 0.22;
const restFor = (side: FlipSide) => (side === 'back' ? 180 : 0);
const other = (side: FlipSide): FlipSide => (side === 'back' ? 'front' : 'back');

type PhotoSize = { width: number; height: number };

/** Metro hands the web bundle the asset's own size; a native require has none. */
function declaredSize(source?: ImageSourcePropType): PhotoSize | null {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return null;
  const { width, height } = source as ImageURISource;
  return width && height ? { width, height } : null;
}

/** A photo reports its intrinsic size on load, at a different depth per platform. */
function sizeFromEvent(event: unknown): PhotoSize | null {
  type EventSize = { naturalWidth?: number; naturalHeight?: number };
  const loaded = event as {
    nativeEvent?: { source?: { width?: number; height?: number }; target?: EventSize | null };
    target?: EventSize | null;
  };
  const width =
    loaded.nativeEvent?.source?.width ??
    loaded.nativeEvent?.target?.naturalWidth ??
    loaded.target?.naturalWidth ??
    0;
  const height =
    loaded.nativeEvent?.source?.height ??
    loaded.nativeEvent?.target?.naturalHeight ??
    loaded.target?.naturalHeight ??
    0;
  return width && height ? { width, height } : null;
}

const sameSize = (current: PhotoSize | null, next: PhotoSize) =>
  current?.width === next.width && current.height === next.height;

const degrees = (value: Animated.Value) =>
  value.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] });

/**
 * Which face is on screen at a given angle. `backfaceVisibility` is flattened
 * away in a web transform, so each face is hidden by opacity just past the
 * edge-on angle instead.
 */
export function faceOpacity(turn: Animated.Value, face: FlipSide) {
  const front = turn.interpolate({
    inputRange: [-360, -270.5, -269.5, -90.5, -89.5, 89.5, 90.5, 269.5, 270.5, 360],
    outputRange: [1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
  });
  return face === 'front' ? front : front.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
}

interface FlipSurfaceProps {
  front?: ImageSourcePropType;
  back?: ImageSourcePropType;
  /** Accessible name without the face, e.g. "Princess Twilight Sparkle, MLPME04-HR-001L3". */
  label: string;
  /** Printed code shown on the fallback face when no photo is bundled. */
  code?: string;
  /** Draw the promo sleeve face, for a row added from a collector's reference. */
  sleeve?: boolean;
  /** The face on screen. The caller owns it so a control can turn the card too. */
  side: FlipSide;
  onSideChange?(side: FlipSide): void;
  /** Leans and lifts the card under a pointer. Off inside a scrollable grid. */
  tilt?: boolean;
  /**
   * Lays printed foil and a moving light glare over the artwork. The viewer
   * turns it on; grid tiles leave it off so scrolling stays cheap.
   */
  sheen?: boolean;
  /** `contain` fits the whole photo (viewer); `cover` fills the frame (tile). */
  fit?: 'cover' | 'contain';
  /** Rounding and clipping applied to the frame and to each face. */
  faceRadius?: number;
  /** Tapped while no printed back is bundled: opens the card instead of turning it. */
  onOpen?(): void;
  /** Hint for the `onOpen` tap, since what it opens differs by screen. */
  openHint?: string;
  /** Bump this to play one pass of light across the card; 0 stays still. */
  shimmer?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * The one flip surface: a printed front and back that turn over on a drag or a
 * tap, with the side as caller state so an external control (the viewer's
 * Front/Back tabs) can turn the same card. The viewer also turns `tilt` on, so
 * the card leans and lifts under the pointer; grid tiles stay flat. On that same
 * screen it can turn `sheen` on for printed foil and a glare that follows the
 * lean; a tile in a scrolling grid keeps both off.
 */
export function FlipSurface({
  front,
  back,
  label,
  code,
  sleeve = false,
  side,
  onSideChange,
  tilt = false,
  sheen = false,
  fit = 'cover',
  faceRadius = 0,
  onOpen,
  openHint = 'Opens card details',
  shimmer,
  style,
}: FlipSurfaceProps) {
  const [turn] = useState(() => new Animated.Value(restFor(side)));
  const [tiltX] = useState(() => new Animated.Value(0));
  const [tiltY] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => new Animated.Value(1));
  /** The frame's measured size and the photo's own, so the sheen can sit on the art. */
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [loadedSize, setLoadedSize] = useState<PhotoSize | null>(null);
  const [loadedBackSize, setLoadedBackSize] = useState<PhotoSize | null>(null);
  /** A tile covers its frame, so the placeholder can fill it until the photo lands. */
  const [loadedFront, setLoadedFront] = useState<ImageSourcePropType | null>(null);
  const frontLoaded = Boolean(front) && loadedFront === front;
  const { colors } = useTheme();
  // Gradient ids are document-wide, so two surfaces in one screen must not
  // share definitions.
  const gradientKey = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  // The pointer already leans the card; the glare rides that lean instead of
  // tracking the pointer a second time, so it also settles back on its own.
  const glareX = tiltY.interpolate({
    inputRange: [-TILT_Y, TILT_Y],
    outputRange: [-GLARE_DRIFT_X, GLARE_DRIFT_X],
  });
  const glareY = tiltX.interpolate({
    inputRange: [-TILT_X, TILT_X],
    outputRange: [-GLARE_DRIFT_Y, GLARE_DRIFT_Y],
  });
  const frontSize = loadedSize ?? declaredSize(front);
  const backSize = loadedBackSize ?? declaredSize(back);
  /** The box a `contain` photo is drawn in: narrower or shorter than the frame. */
  const containBox = (size: PhotoSize | null) => {
    if (!size || !frame.width || !frame.height) return null;
    const scale = Math.min(frame.width / size.width, frame.height / size.height);
    const width = size.width * scale;
    const height = size.height * scale;
    return { left: (frame.width - width) / 2, top: (frame.height - height) / 2, width, height };
  };
  // A `contain` photo is letterboxed inside the frame, so the box it is drawn
  // in — not the frame — is what gets rounded and what the foil and glare sit on.
  const frontBox = fit === 'contain' ? containBox(frontSize) : null;
  const backBox = fit === 'contain' ? containBox(backSize) : null;
  const artBox =
    fit === 'cover'
      ? { left: 0, top: 0, width: frame.width, height: frame.height }
      : frontBox;
  /** The tile's photo has arrived (or failed), so the placeholder can go. */
  const markFrontLoaded = () => setLoadedFront(front ?? null);
  // The scans carry the card's own rounded corner on white, so the clip follows
  // the drawn width at the measured baked radius (see `photoCorner`).
  const photoRadius = photoCornerRadius(frontBox?.width ?? frame.width, faceRadius);
  const backRadius = photoCornerRadius(backBox?.width ?? frame.width, faceRadius);
  /** Both platforms report the photo's intrinsic size on load, at different depths. */
  const rememberFrontSize = (event: unknown) => {
    const size = sizeFromEvent(event);
    if (size) setLoadedSize((current) => (sameSize(current, size) ? current : size));
  };
  const rememberBackSize = (event: unknown) => {
    const size = sizeFromEvent(event);
    if (size) setLoadedBackSize((current) => (sameSize(current, size) ? current : size));
  };
  const frameRef = useRef<ComponentRef<typeof Pressable>>(null);
  // The web build's `onLayout` rides a ResizeObserver that this preview does
  // not deliver, so the frame is measured straight from the node there. Native
  // keeps the layout event on the measuring view below.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = frameRef.current as unknown as HTMLElement | null;
    if (!node?.getBoundingClientRect) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setFrame((current) =>
        Math.round(current.width) === Math.round(rect.width) &&
        Math.round(current.height) === Math.round(rect.height)
          ? current
          : { width: rect.width, height: rect.height },
      );
    };
    measure();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);
  // The gesture commits the side itself, so this keeps the prop effect from
  // replaying a turn the gesture already started.
  const committed = useRef<FlipSide>(side);
  const dragging = useRef(false);
  const dragFrom = useRef<number | null>(null);
  const dragStart = useRef(0);
  const dragWidth = useRef(1);
  const hovering = useRef(false);

  /**
   * Turn to a flat multiple of 180°, then park the value at its resting angle:
   * every flat multiple shows the same face, so that snap is invisible.
   */
  const settle = useCallback(
    (flat: number, target: FlipSide) => {
      if (target !== committed.current) {
        committed.current = target;
        onSideChange?.(target);
      }
      Animated.timing(turn, { toValue: flat, duration: TURN_MS, useNativeDriver: false }).start(
        () => turn.setValue(restFor(target)),
      );
    },
    [onSideChange, turn],
  );

  // A control outside the surface can turn the card without a gesture.
  useEffect(() => {
    if (side === committed.current) return;
    const flat = restFor(committed.current) + 180;
    committed.current = side;
    Animated.timing(turn, { toValue: flat, duration: TURN_MS, useNativeDriver: false }).start(
      () => turn.setValue(restFor(side)),
    );
  }, [side, turn]);

  // Dragging is pointer work, so the web reads the pointer itself; a touch
  // screen only gets the tap, with the viewer's Front/Back control as fallback.
  useEffect(() => {
    if (Platform.OS !== 'web' || !back) return;
    const node = frameRef.current as unknown as HTMLElement | null;
    if (!node?.addEventListener) return;

    const onPointerDown = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      if (!rect.width) return;
      dragging.current = true;
      dragFrom.current = restFor(side);
      dragStart.current = event.clientX;
      dragWidth.current = rect.width;
      // Drop any angle left behind by a turn that never finished.
      turn.setValue(restFor(side));
    };

    const onPointerMove = (event: PointerEvent) => {
      const from = dragFrom.current;
      if (dragging.current && from !== null) {
        const pulled = from + ((event.clientX - dragStart.current) / dragWidth.current) * 180;
        turn.setValue(Math.min(from + 180, Math.max(from - 180, pulled)));
        return;
      }
      if (!tilt) return;

      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (!hovering.current) {
        hovering.current = true;
        Animated.timing(lift, { toValue: LIFT, duration: 140, useNativeDriver: false }).start();
      }
      tiltX.setValue(-((event.clientY - rect.top) / rect.height - 0.5) * 2 * TILT_X);
      tiltY.setValue(((event.clientX - rect.left) / rect.width - 0.5) * 2 * TILT_Y);
    };

    const onPointerUp = (event: PointerEvent) => {
      const from = dragFrom.current;
      dragFrom.current = null;
      if (!dragging.current || from === null) return;
      dragging.current = false;

      const delta = event.clientX - dragStart.current;
      const pulled = from + (delta / dragWidth.current) * 180;
      const landed = Math.abs(delta) < TAP_SLOP ? from + (side === 'back' ? -180 : 180) : pulled;
      const flat = Math.round(landed / 180) * 180;
      const target: FlipSide = ((flat % 360) + 360) % 360 === 180 ? 'back' : 'front';
      settle(flat, target);
    };

    const onPointerLeave = () => {
      if (!tilt) return;
      hovering.current = false;
      Animated.parallel([
        Animated.timing(tiltX, { toValue: 0, duration: 220, useNativeDriver: false }),
        Animated.timing(tiltY, { toValue: 0, duration: 220, useNativeDriver: false }),
        Animated.timing(lift, { toValue: 1, duration: 220, useNativeDriver: false }),
      ]).start();
    };

    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('pointermove', onPointerMove);
    node.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      node.removeEventListener('pointerdown', onPointerDown);
      node.removeEventListener('pointermove', onPointerMove);
      node.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [back, side, tilt, lift, tiltX, tiltY, turn, settle]);

  const flip = () => settle(restFor(side) + 180, other(side));

  return (
    <Pressable
      ref={frameRef}
      accessibilityRole={back ? 'button' : onOpen ? 'link' : 'image'}
      accessibilityLabel={`${label}, ${side} artwork`}
      accessibilityHint={back ? 'Drag or tap the card to flip it' : onOpen ? openHint : undefined}
      accessibilityActions={back ? [{ name: 'activate', label: 'Flip card' }] : undefined}
      onAccessibilityAction={(event) => {
        if (back && event.nativeEvent.actionName === 'activate') flip();
      }}
      onPress={back ? (Platform.OS === 'web' ? undefined : flip) : onOpen}
      style={[styles.frame, faceRadius > 0 && { borderRadius: faceRadius }, style]}
    >
      {/* Only where the photo fills the frame: a `contain` viewer card is
          letterboxed, and a frame-sized placeholder would be the wrong shape. */}
      {fit === 'cover' && front && !frontLoaded ? (
        <Skeleton style={{ borderRadius: photoRadius }} />
      ) : null}
      <Animated.View
        style={[
          styles.stage,
          {
            transform: [
              { perspective: 900 },
              { rotateX: degrees(tiltX) },
              { rotateY: degrees(tiltY) },
              { scale: lift },
            ],
          },
        ]}
      >
        {/* Measures the stage for the sheen: an animated view's layout event is
            not delivered on web, and a plain one here changes nothing visually. */}
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setFrame((current) =>
              current.width === width && current.height === height ? current : { width, height },
            );
          }}
        />
        {back ? (
          <Animated.View
            style={[styles.flip, { transform: [{ perspective: 900 }, { rotateY: degrees(turn) }] }]}
          >
            <Animated.Image
              source={front}
              style={[
                styles.face,
                frontBox,
                { borderRadius: photoRadius, opacity: faceOpacity(turn, 'front') },
              ]}
              resizeMode={frontBox ? 'cover' : fit}
              accessible={false}
              onLoad={(event) => {
                rememberFrontSize(event);
                markFrontLoaded();
              }}
              onError={markFrontLoaded}
            />
            {/* The printed back is always drawn whole, so a landscape back is
                letterboxed rather than cropped even in a portrait tile. */}
            <Animated.Image
              source={back}
              style={[
                styles.face,
                styles.backFace,
                backBox,
                { borderRadius: backRadius, opacity: faceOpacity(turn, 'back') },
              ]}
              resizeMode={backBox ? 'cover' : 'contain'}
              onLoad={rememberBackSize}
              accessible={false}
            />
          </Animated.View>
        ) : front ? (
          <Image
            source={front}
            style={[
              styles.face,
              frontBox,
              { borderRadius: photoRadius },
            ]}
            resizeMode={frontBox ? 'cover' : fit}
            accessible={false}
            onLoad={(event) => {
              rememberFrontSize(event);
              markFrontLoaded();
            }}
            onError={markFrontLoaded}
          />
        ) : (
          <ArtworkPlaceholder
            label={label}
            code={code}
            sleeve={sleeve}
            style={styles.placeholder}
          />
        )}
        {/* Printed foil and glare: decorative, so screen readers skip them and
            they never take the pointer away from the card underneath. They ride
            the front face's opacity, so turning to the printed back leaves no
            sheen over a face that has none. */}
        {sheen && front && artBox ? (
          <Animated.View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.sheen,
              artBox,
              { borderRadius: photoRadius, opacity: faceOpacity(turn, 'front') },
            ]}
          >
            <Svg
              style={StyleSheet.absoluteFill}
              viewBox="0 0 100 140"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient
                  id={`${gradientKey}-foil`}
                  x1="0"
                  y1="0"
                  x2="100"
                  y2="140"
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop offset="0" stopColor={FOIL_STOPS[0].color} stopOpacity={FOIL_STOPS[0].opacity} />
                  <Stop
                    offset="0.35"
                    stopColor={FOIL_STOPS[1].color}
                    stopOpacity={FOIL_STOPS[1].opacity}
                  />
                  <Stop
                    offset="0.7"
                    stopColor={FOIL_STOPS[2].color}
                    stopOpacity={FOIL_STOPS[2].opacity}
                  />
                  <Stop offset="1" stopColor={FOIL_STOPS[3].color} stopOpacity={FOIL_STOPS[3].opacity} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="140" fill={`url(#${gradientKey}-foil)`} />
            </Svg>
            <Animated.View
              style={[styles.glare, { transform: [{ translateX: glareX }, { translateY: glareY }] }]}
            >
              <Svg
                style={StyleSheet.absoluteFill}
                viewBox="0 0 100 140"
                preserveAspectRatio="none"
              >
                <Defs>
                  <RadialGradient
                    id={`${gradientKey}-glare`}
                    cx="32"
                    cy="28"
                    r="52"
                    gradientUnits="userSpaceOnUse"
                  >
                    <Stop offset="0" stopColor={colors.onScrim} stopOpacity={GLARE_OPACITY} />
                    <Stop
                      offset="0.6"
                      stopColor={colors.onScrim}
                      stopOpacity={GLARE_OPACITY * 0.3}
                    />
                    <Stop offset="1" stopColor={colors.onScrim} stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Rect x="0" y="0" width="100" height="140" fill={`url(#${gradientKey}-glare)`} />
              </Svg>
            </Animated.View>
          </Animated.View>
        ) : null}
      </Animated.View>
      {shimmer === undefined ? null : (
        <Shimmer run={shimmer} style={{ borderRadius: photoRadius }} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    userSelect: 'none',
    cursor: 'pointer',
  },
  stage: {
    flex: 1,
  },
  flip: {
    flex: 1,
  },
  // Each face rounds and clips itself: an `overflow: hidden` frame flattens the
  // turn, and without a clipping frame the front would paint over the back.
  // Fills the frame by default; a `contain` face overrides it with the measured
  // box the photo is actually drawn in.
  face: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  backFace: {
    transform: [{ rotateY: '180deg' }],
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  sheen: {
    position: 'absolute',
    overflow: 'hidden',
  },
  // The highlight is bigger than the card so sliding it never exposes an edge.
  glare: {
    position: 'absolute',
    top: -30,
    left: -30,
    right: -30,
    bottom: -30,
  },
});
