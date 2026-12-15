import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CharacterScreen from '@/app/character/[id]';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import { ToastProvider } from '@/features/feedback/ToastProvider';
import { characterProfile } from '@/repositories/catalogRepository';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'ch-princess-twilight-sparkle' }),
}));

jest.mock('lucide-react-native', () => {
  const icon = () => null;
  return new Proxy(
    { __esModule: true },
    {
      get: (target: object, name: string) =>
        name in target ? Reflect.get(target, name) : icon,
    },
  );
});

jest.mock('@/repositories/deviceStorage', () => ({
  deviceStorage: {
    getItem: async () => null,
    setItem: async () => undefined,
    removeItem: async () => undefined,
  },
}));

jest.mock('@/components/catalog/CardTile', () => ({
  CardTile: () => null,
}));

jest.mock('@/components/ui/FilterSheet', () => ({
  FilterSheet: ({
    visible,
    children,
  }: {
    visible: boolean;
    children: ReactNode;
  }) => (visible ? children : null),
}));

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderCharacterRoute() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <ToastProvider>
            <CharacterScreen />
          </ToastProvider>
        </ThemeProvider>
      </CollectionProvider>
    </SafeAreaProvider>,
  );
}

function expectToggle(testID: string, selected: boolean) {
  const toggle = screen.getByTestId(testID);
  expect(toggle.props.accessibilityRole).toBe('togglebutton');
  expect(toggle.props.accessibilityState).toEqual({ selected });
}

describe('character route', () => {
  const total = characterProfile('ch-princess-twilight-sparkle')?.printings.length ?? 0;

  it('switches ownership toggles and filters the printings', async () => {
    await renderCharacterRoute();

    expect(total).toBeGreaterThan(0);
    expect(screen.getAllByText('Princess Twilight Sparkle').length).toBeGreaterThan(0);
    const group = screen.getByTestId('ownership-group');
    expect(group.props.role).toBe('group');
    expect(group.props.accessibilityLabel).toBe('Ownership');
    expectToggle('ownership-all', true);

    await fireEvent.press(screen.getByTestId('ownership-owned'));
    expectToggle('ownership-owned', true);
    expectToggle('ownership-all', false);
    expect(screen.getByText(`Showing 0 of ${total} printings`)).toBeTruthy();
    expect(screen.getByText('No cards match these filters')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('ownership-missing'));
    expectToggle('ownership-missing', true);
    expectToggle('ownership-owned', false);
    expect(screen.getByText(`Showing ${total} of ${total} printings`)).toBeTruthy();
    expect(screen.queryByText('No cards match these filters')).toBeNull();
  });

  it('searches the character cards and switches grid density', async () => {
    await renderCharacterRoute();

    await fireEvent.changeText(
      screen.getByTestId('character-card-search'),
      'MLPME01-R-001L1',
    );
    expect(screen.getByText(`Showing 1 of ${total} printings`)).toBeTruthy();

    // The test renderer reports a 2x font scale, and a large text size takes the
    // room three columns need, so the grid starts two-up here.
    expect(screen.getByTestId('character-density').props.accessibilityLabel).toContain(
      'two columns',
    );
    await fireEvent.press(screen.getByTestId('character-density'));
    expect(screen.getByTestId('character-density').props.accessibilityLabel).toContain(
      'three columns',
    );
  });

  it('opens filters with qualified set labels and active state', async () => {
    await renderCharacterRoute();

    expect(screen.getByTestId('character-filters').props.accessibilityLabel).toBe(
      'Filters',
    );
    await fireEvent.press(screen.getByTestId('character-filters'));
    expect(screen.getByTestId('set-filter-mlp-moon-1').props.accessibilityLabel).toBe(
      'Series 1 · Moon Edition',
    );
    expect(
      screen.getByTestId('set-filter-mlp-fun-moments-1').props.accessibilityLabel,
    ).toBe('Series 1 · Fun Moments Edition');
    expect(screen.getByTestId('set-filter-mlp-promo-1').props.accessibilityLabel).toBe(
      'Promo Cards',
    );

    await fireEvent.press(screen.getByTestId('set-filter-mlp-moon-1'));
    expect(screen.getByTestId('character-filters').props.accessibilityLabel).toBe(
      'Filters, active',
    );
  });

  it('opens with the set layout: collected ring, bulk mark and wishlist', async () => {
    await renderCharacterRoute();

    expect(screen.getByText(`0 of ${total} collected`)).toBeTruthy();
    expect(screen.getByText(`I have all ${total} printings`)).toBeTruthy();
    expect(screen.getByText(`Wish for every missing card (${total})`)).toBeTruthy();
  });

  it('marks every printing from the confirmed bulk action, with undo', async () => {
    await renderCharacterRoute();

    await fireEvent.press(screen.getByText(`I have all ${total} printings`));
    expect(
      screen.getByText(
        `Mark all ${total} printings for Princess Twilight Sparkle as owned?`,
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText(`Mark all ${total} owned`));

    expect(screen.getByText(`${total} printings marked owned`)).toBeTruthy();
    expect(screen.getByText(`${total} of ${total} collected`)).toBeTruthy();
    expect(screen.queryByText(`I have all ${total} printings`)).toBeNull();
  });
});
