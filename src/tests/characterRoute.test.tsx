import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CharacterScreen from '@/app/character/[id]';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'identity-princess-twilight-sparkle' }),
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
          <CharacterScreen />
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
  it('switches ownership toggles and filters the printings', async () => {
    await renderCharacterRoute();

    expect(screen.getAllByText('Princess Twilight Sparkle').length).toBeGreaterThan(0);
    const group = screen.getByTestId('ownership-group');
    expect(group.props.role).toBe('group');
    expect(group.props.accessibilityLabel).toBe('Ownership');
    expectToggle('ownership-all', true);

    await fireEvent.press(screen.getByTestId('ownership-owned'));
    expectToggle('ownership-owned', true);
    expectToggle('ownership-all', false);
    expect(screen.getByTestId('character-filters').props.accessibilityLabel).toBe(
      'Filters',
    );
    expect(screen.getByText('0 of 301 printings')).toBeTruthy();
    expect(screen.getByText('No printings match these filters')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('ownership-missing'));
    expectToggle('ownership-missing', true);
    expectToggle('ownership-owned', false);
    expect(screen.getByText('301 of 301 printings')).toBeTruthy();
    expect(screen.queryByText('No printings match these filters')).toBeNull();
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
});
