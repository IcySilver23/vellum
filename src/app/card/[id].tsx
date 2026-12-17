import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Heart,
  Maximize2,
  Minus,
  SearchX,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Artwork } from '@/components/catalog/Artwork';
import { ContactShadow } from '@/components/catalog/ContactShadow';
import { FlipSurface, type FlipSide } from '@/components/catalog/FlipSurface';
import { QuantityStepper } from '@/components/catalog/QuantityStepper';
import { RarityBadge } from '@/components/catalog/RarityBadge';
import { RaritySheet } from '@/components/catalog/RaritySheet';
import { RecentSalesPanel } from '@/components/catalog/RecentSalesPanel';
import { YourPricePanel } from '@/components/catalog/YourPricePanel';
import { DetailHeader } from '@/components/layout/Headers';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/Panel';
import { Tag } from '@/components/ui/Tag';
import { cardArtSource, cardBackArtSource, isStandInBack } from '@/domain/artwork';
import { backArtCredit, frontArtCredit } from '@/domain/artworkCredits';
import { CONDITION_LABELS, CONDITIONS } from '@/domain/collection';
import { ebayListingsUrl, ebaySoldSearchUrl } from '@/domain/marketLinks';
import {
  formatUsd,
  matchPriceGuide,
  priceGuideCheckedLabel,
} from '@/domain/pricecharting';
import { useCollection } from '@/features/collection/CollectionProvider';
import { useRemoveWithUndo } from '@/features/collection/useRemoveWithUndo';
import { useSetPrices } from '@/features/prices/useSetPrices';
import { staticRelease } from '@/features/release/siteMode';
import { useDesktopLayout } from '@/hooks/useDesktopLayout';
import { finishLabel, languageLabel } from '@/domain/labels';
import {
  isReferenceSource,
  printingSourceNote,
  REFERENCE_LABEL,
} from '@/domain/provenance';
import {
  characterRefsFor,
  findPrinting,
  findSet,
  getRarity,
  setPrintings,
  variantsOf,
} from '@/repositories/catalogRepository';
import { pricechartingGuideFor } from '@/repositories/pricechartingStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typography } from '@/theme/tokens';

/** One of the two eBay checks under the value: an opened page, never read. */
function MarketLink({
  text,
  accessibilityLabel,
  accessibilityHint,
  url,
}: {
  text: string;
  accessibilityLabel: string;
  accessibilityHint: string;
  url: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        Linking.openURL(url).catch(() => undefined);
      }}
      style={({ pressed }) => [
        styles.marketLink,
        { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <ArrowUpRight size={14} color={colors.text} strokeWidth={2} />
      <Text style={[typography.meta, { color: colors.text }]}>{text}</Text>
    </Pressable>
  );
}

export default function CardScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const printingId = Array.isArray(params.id) ? params.id[0] : params.id;
  const printing = printingId ? findPrinting(printingId) : undefined;

  const { colors } = useTheme();
  const desktop = useDesktopLayout();
  const { quantityFor, entryFor, isWishlisted, setQuantity, updateCondition, toggleWishlist } =
    useCollection();
  const removeWithUndo = useRemoveWithUndo();
  const [rarityGuideOpen, setRarityGuideOpen] = useState(false);
  // Closed, so the market value below is one short scroll away instead of
  // waiting behind every language and finish the card was printed in.
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [side, setSide] = useState<FlipSide>('front');
  // Bumped on every add, so the card shows one pass of light for the tap.
  const [shimmerRun, setShimmerRun] = useState(0);

  // The card page reads the guide the set page already keeps: matching the
  // whole set, not this card alone, is what gives a shared row to the same
  // printing both screens count it for.
  const priceGuide = printing ? pricechartingGuideFor(printing.setId) : undefined;
  const prices = useSetPrices(printing?.setId ?? '', priceGuide?.slug ?? null);
  const priceMatch = useMemo(() => {
    if (!printing || !prices.guide) return null;
    return matchPriceGuide(setPrintings(printing.setId), prices.guide.entries);
  }, [printing, prices.guide]);
  const priceCents = priceMatch?.prices.get(printing?.id ?? '') ?? null;
  // A console page can exist and price nothing at all (Moon Edition Series 2),
  // which is a different reason from a row this guide leaves unpriced.
  const guidePricesNothing = priceMatch !== null && priceMatch.priced === 0;
  const priceChecked = priceGuideCheckedLabel(prices.guide?.fetchedAt ?? null);

  if (!printing) {
    return (
      <Screen padBottom>
        <DetailHeader title="Card" />
        <EmptyState
          icon={SearchX}
          title="Printing not found"
          message="This printing is not in the active catalog."
          actionLabel="Search the catalog"
          onAction={() => router.replace('/search')}
        />
      </Screen>
    );
  }

  const quantity = quantityFor(printing.id);
  const entry = entryFor(printing.id);
  const rarity = getRarity(printing.rarityId);
  const set = findSet(printing.setId);
  const characterRefs = characterRefsFor(printing);
  const variants = variantsOf(printing);
  const wishlisted = isWishlisted(printing.id);
  const condition = entry?.condition ?? 'NM';
  // Rows added from a collector's reference say so, instead of carrying the
  // catalog badge's community wording as if they came from the same checklist.
  const referenceRow = isReferenceSource(printing.sourceId);
  const sourceNote = printingSourceNote(printing.sourceId);

  const changeQuantity = (next: number) => {
    if (next === 0) {
      removeWithUndo(printing.id, printing.name);
      return;
    }
    setQuantity(printing.id, next);
    if (next > quantity) setShimmerRun((run) => run + 1);
  };

  return (
    <Screen>
      <DetailHeader
        title="Card details"
        subtitle={printing.code}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open full-screen artwork viewer"
            hitSlop={4}
            onPress={() =>
              router.push({ pathname: '/inspect/[id]', params: { id: printing.id } })
            }
            style={({ pressed }) => [
              styles.headerAction,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Maximize2 size={18} color={colors.text} strokeWidth={2} />
          </Pressable>
        }
      />

      {/* The card turns here, on the page it belongs to: it leans under a
          pointer with printed foil and glare, and a drag or tap turns it over.
          The shadow shows here because this card sits on the page; the card's
          own box covers its top half, so it reads as cast. */}
      <View style={desktop ? styles.desktopLayout : undefined}>
        <View style={desktop ? styles.desktopArtColumn : undefined}>
          <View style={styles.artStage}>
            <ContactShadow style={styles.contactShadow} />
            <FlipSurface
              front={cardArtSource(printing.id)}
              back={cardBackArtSource(printing.id)}
              label={`${printing.name}, ${printing.code}`}
              code={printing.code}
              sleeve={referenceRow}
              side={side}
              onSideChange={setSide}
              tilt
              sheen
              fit="contain"
              faceRadius={radius.cardImage}
              shimmer={shimmerRun}
              onOpen={() => router.push({ pathname: '/inspect/[id]', params: { id: printing.id } })}
              openHint="Opens the full-screen artwork"
              style={[styles.art, desktop && styles.artDesktop]}
            />
          </View>
          <Text style={[typography.meta, styles.artCaption, { color: colors.textMuted }]}>
            {side === 'back'
              ? `Back artwork · ${backArtCredit(printing.sourceId, isStandInBack(printing.id))}`
              : cardArtSource(printing.id)
                ? `Front artwork · ${frontArtCredit(printing.sourceId)}`
                : 'No card art is published · the face above is the app’s own design'}
          </Text>
        </View>

        <View style={desktop ? styles.desktopInfoColumn : undefined}>
      <View style={[styles.titleBlock, desktop && styles.titleBlockDesktop]}>
        <Text
          accessibilityRole="header"
          style={[desktop ? typography.display : typography.page, { color: colors.text }]}
        >
          {printing.name}
        </Text>
        <View style={styles.subRow}>
          {rarity ? (
            <RarityBadge
              code={rarity.code}
              label={rarity.label}
              onPress={() => setRarityGuideOpen(true)}
            />
          ) : null}
          <Text style={[typography.meta, { color: colors.textMuted }]}>
            {printing.code} · {rarity ? rarity.label : 'Rarity unknown'} ·{' '}
            {languageLabel(printing.language)} · {printing.region}
          </Text>
        </View>
        {characterRefs.length > 0 ? (
          <View style={styles.characterRow}>
            <Text style={[typography.body, { color: colors.textMuted }]}>Character:</Text>
            {characterRefs.map((character) => (
              <Pressable
                key={character.id}
                accessibilityRole="link"
                accessibilityLabel={`Open ${character.name}`}
                onPress={() =>
                  router.push({
                    pathname: '/character/[id]',
                    params: { id: character.id },
                  })
                }
                style={({ pressed }) => [
                  styles.characterLink,
                  { opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <Text
                  style={[
                    typography.body,
                    styles.characterLinkText,
                    { color: colors.text },
                  ]}
                >
                  {character.name}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {set ? `${set.name} · ${set.waveLabel}` : 'Unknown set'}
        </Text>
      </View>

      <View style={styles.chipRow}>
        <Tag label={finishLabel(printing.finish)} />
        {printing.variantLabel ? <Tag label={printing.variantLabel} /> : null}
        <Tag label={referenceRow ? REFERENCE_LABEL : 'Unverified printing'} />
      </View>

      {sourceNote ? (
        <Text style={[typography.meta, { color: colors.textMuted }]}>{sourceNote}</Text>
      ) : null}

      {/* Above the collection panel, so the value is on the screen a card opens
          on instead of under it, and above the printings dropdown at that. */}
      <Panel tone="muted" style={styles.pricePanel}>
        <Text style={[typography.meta, { color: colors.textMuted }]}>Market value</Text>
        {priceCents !== null ? (
          <>
            <Text
              accessibilityLabel={`Market value ${formatUsd(priceCents)}`}
              style={[typography.section, { color: colors.text }]}
            >
              {formatUsd(priceCents)}
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {`PriceCharting's own current card value${priceChecked ? `, checked ${priceChecked}` : ''}. It is not sold history and not a quote, and it prices this printing only when the guide lists its row.`}
            </Text>
          </>
        ) : !priceGuide ? (
          <>
            <Text style={[typography.section, { color: colors.text }]}>Not available</Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              PriceCharting publishes no guide for this set, so no value is shown rather
              than invented.
            </Text>
          </>
        ) : prices.status === 'loading' ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>
            Checking PriceCharting…
          </Text>
        ) : prices.status === 'unavailable' ? (
          <>
            <Text style={[typography.section, { color: colors.text }]}>Unavailable</Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              PriceCharting did not answer, so no value is shown rather than a guess.
            </Text>
          </>
        ) : guidePricesNothing ? (
          <>
            <Text style={[typography.section, { color: colors.text }]}>Listed, not priced</Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {`PriceCharting's page for this set lists this printing but prices none of the set's cards${priceChecked ? ` (checked ${priceChecked})` : ''}: it records a value only where a sale gives it one. Nothing is shown rather than a guess.`}
            </Text>
          </>
        ) : (
          <>
            <Text style={[typography.section, { color: colors.text }]}>Not priced</Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              The guide lists no value for this printing, so the field stays empty
              rather than being counted as free.
            </Text>
          </>
        )}

        {/* Every printing has a code, so the card has a market check even
            where no guide prices its set. The pages are opened, not read. */}
        <View style={styles.marketLinks}>
          <MarketLink
            text="Check sold prices"
            accessibilityLabel={`Check sold prices for ${printing.name}, ${printing.code} on eBay`}
            accessibilityHint="Opens eBay's sold listings in your browser"
            url={ebaySoldSearchUrl(printing.code)}
          />
          <MarketLink
            text="Check current listings"
            accessibilityLabel={`Check what ${printing.name}, ${printing.code} is listed at on eBay`}
            accessibilityHint="Opens eBay's open listings in your browser"
            url={ebayListingsUrl(printing.code)}
          />
        </View>
        <Text style={[typography.meta, { color: colors.textMuted }]}>
          {`A sold result is a completed sale and an open listing is a seller's ask; neither is a valuation.${
            staticRelease()
              ? ''
              : " The links open eBay's pages; the panel below reads sold rows through The Card API."
          }`}
        </Text>
      </Panel>

      {staticRelease() ? null : (
        <RecentSalesPanel
          printingId={printing.id}
          label={`${printing.name}, ${printing.code}`}
        />
      )}

      <YourPricePanel
        printingId={printing.id}
        label={`${printing.name}, ${printing.code}`}
      />

      <Panel style={styles.ownedPanel}>
        <View style={styles.ownedHeader}>
          <View style={styles.ownedText}>
            <Text style={[typography.section, { color: colors.text }]}>
              {quantity === 0 ? 'Not in your collection' : 'In your collection'}
            </Text>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {quantity === 0
                ? 'Add a copy to start tracking this printing.'
                : `${quantity} ${quantity === 1 ? 'copy' : 'copies'} · ${CONDITION_LABELS[condition]}`}
            </Text>
          </View>
          {quantity > 0 ? (
            <View accessible accessibilityLabel="Owned" style={styles.check}>
              <Check size={14} color={colors.success} strokeWidth={3} />
            </View>
          ) : null}
        </View>

        {quantity === 0 ? (
          <Button label="Add a copy" variant="holo" onPress={() => changeQuantity(1)} />
        ) : (
          <>
            <View style={styles.stepperRow}>
              <QuantityStepper
                quantity={quantity}
                onChange={changeQuantity}
                label={`${printing.name}, ${printing.code}`}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove all copies"
                onPress={() => changeQuantity(0)}
                style={({ pressed }) => [
                  styles.removeAll,
                  { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Minus size={14} color={colors.text} strokeWidth={2.4} />
                <Text style={[typography.meta, { color: colors.text }]}>Remove all</Text>
              </Pressable>
            </View>

            <Text style={[typography.meta, { color: colors.textMuted }]}>Condition</Text>
            <View style={styles.chipRow}>
              {CONDITIONS.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  selected={condition === option}
                  onPress={() => updateCondition(printing.id, option)}
                  accessibilityLabel={`${option}, ${CONDITION_LABELS[option]}`}
                />
              ))}
            </View>
            <Text style={[typography.meta, { color: colors.textMuted }]}>
              {CONDITION_LABELS[condition]}. Condition is stored per printing.
            </Text>
          </>
        )}
      </Panel>

      <Button
        label={wishlisted ? 'On your wishlist' : 'Add to wishlist'}
        icon={Heart}
        variant="secondary"
        onPress={() => toggleWishlist(printing.id)}
        accessibilityHint={wishlisted ? 'Removes from the wishlist' : 'Adds to the wishlist independently of ownership'}
        testID="wishlist-toggle"
      />

      {variants.length > 0 ? (
        <View style={styles.variants}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: variantsOpen }}
            aria-expanded={variantsOpen}
            accessibilityLabel={`Related printings, ${variants.length} ${variants.length === 1 ? 'printing' : 'printings'}, ${variantsOpen ? 'expanded' : 'collapsed'}`}
            accessibilityHint={
              variantsOpen ? 'Hides the printings' : 'Shows the printings'
            }
            onPress={() => setVariantsOpen((open) => !open)}
            testID="printings-toggle"
            style={({ pressed }) => [
              styles.variantsToggle,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={styles.variantsToggleText}>
              <Text style={[typography.section, { color: colors.text }]}>
                Related printings
              </Text>
              <Text style={[typography.meta, { color: colors.textMuted }]}>
                {variants.length} {variants.length === 1 ? 'printing' : 'printings'} · same
                card in another language or finish, tracked separately
              </Text>
            </View>
            {variantsOpen ? (
              <ChevronUp size={18} color={colors.text} strokeWidth={2.2} />
            ) : (
              <ChevronDown size={18} color={colors.text} strokeWidth={2.2} />
            )}
          </Pressable>
          {variantsOpen
            ? variants.map((variant) => {
                const variantQuantity = quantityFor(variant.id);
                return (
                  <Pressable
                    key={variant.id}
                    accessibilityRole="link"
                    accessibilityLabel={`${variant.name}, ${variant.code}, ${languageLabel(variant.language)}, ${variantQuantity === 0 ? 'not owned' : `${variantQuantity} owned`}`}
                    onPress={() =>
                      router.push({ pathname: '/card/[id]', params: { id: variant.id } })
                    }
                    style={({ pressed }) => [
                      styles.variantRow,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={styles.variantArt}>
                      <Artwork
                        source={cardArtSource(variant.id)}
                        label={`${variant.name} ${variant.code}`}
                      />
                    </View>
                    <View style={styles.variantText}>
                      <Text style={[typography.bodyStrong, { color: colors.text }]}>
                        {variant.code}
                      </Text>
                      <Text style={[typography.meta, { color: colors.textMuted }]}>
                        {languageLabel(variant.language)} ·{' '}
                        {variant.variantLabel ?? finishLabel(variant.finish)}
                      </Text>
                    </View>
                    <Text style={[typography.meta, { color: colors.textMuted }]}>
                      {variantQuantity === 0 ? 'Missing' : `${variantQuantity} owned`}
                    </Text>
                    <ChevronRight size={16} color={colors.textMuted} strokeWidth={2} />
                  </Pressable>
                );
              })
            : null}
        </View>
      ) : null}

      <Text style={[typography.meta, styles.footer, { color: colors.textMuted }]}>
        Card artwork is bundled at thumbnail size for personal use: fronts and backs from the
        community MLP Merch Kayou database and Shimmer&apos;s checklists, with stand-in backs labeled.
        Rights stay with KAYOU and Hasbro. This printing comes from the active catalog, not a
        verified Kayou card list.
      </Text>
        </View>
      </View>

      <RaritySheet
        visible={rarityGuideOpen}
        onClose={() => setRarityGuideOpen(false)}
        rarity={rarity ?? null}
        setId={printing.setId}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerAction: {
    width: 44,
    height: 44,
    borderRadius: radius.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artStage: {
    width: '100%',
    alignItems: 'center',
  },
  art: {
    width: '72%',
    maxWidth: 250,
    aspectRatio: 5 / 7,
  },
  artDesktop: {
    width: '88%',
    maxWidth: 380,
  },
  desktopLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xxl,
  },
  desktopArtColumn: {
    width: '42%',
    maxWidth: 460,
    minWidth: 260,
    flexShrink: 0,
  },
  desktopInfoColumn: {
    flex: 1,
    minWidth: 0,
  },
  contactShadow: {
    left: '14%',
    right: '14%',
    bottom: -15,
    height: 32,
  },
  artCaption: {
    textAlign: 'center',
    // Room for the contact shadow so it never sits behind the credit line.
    marginTop: spacing.md,
  },
  titleBlock: {
    marginTop: spacing.lg,
    gap: spacing.xs,
  },
  titleBlockDesktop: {
    marginTop: 0,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  ownedPanel: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  ownedHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  ownedText: {
    flex: 1,
    gap: 2,
  },
  check: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  removeAll: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: radius.button,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  variants: {
    marginTop: spacing.xl,
    gap: spacing.xs,
  },
  variantsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.button,
    padding: spacing.sm,
    minHeight: 56,
  },
  variantsToggleText: {
    flex: 1,
    gap: 1,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.button,
    padding: spacing.xs,
    minHeight: 56,
    marginTop: spacing.xs,
  },
  variantArt: {
    width: 34,
  },
  variantText: {
    flex: 1,
    gap: 1,
  },
  pricePanel: {
    marginTop: spacing.xl,
    gap: spacing.xxs,
  },
  marketLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  marketLink: {
    minHeight: 44,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.sm,
  },
  characterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  characterLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  characterLinkText: {
    textDecorationLine: 'underline',
  },
  footer: {
    marginTop: spacing.lg,
  },
});
