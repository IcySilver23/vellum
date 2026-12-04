import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CharactersScreen from '@/app/characters';
import { CollectionProvider } from '@/features/collection/CollectionProvider';
import {
  DEMO_CATALOG_DATASET,
  MLP_CATALOG_DATASET,
  publishCatalogDataset,
} from '@/repositories/catalogStore';
import type { KeyValueStorage } from '@/repositories/persistence';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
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

jest.mock('@/components/catalog/CharacterTile', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  const actual =
    jest.requireActual<typeof import('@/components/catalog/CharacterTile')>(
      '@/components/catalog/CharacterTile',
    );
  return {
    ...actual,
    CharacterTile: ({ page }: { page: { name: string } }) => <Text>{page.name}</Text>,
  };
});

const storage: KeyValueStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderCharactersRoute() {
  await render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <CollectionProvider storage={storage}>
        <ThemeProvider>
          <CharactersScreen />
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

describe('characters route', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    publishCatalogDataset(DEMO_CATALOG_DATASET);
  });

  afterEach(async () => {
    // VirtualizedList schedules its next render on a timer; run it inside act
    // before Testing Library unmounts the route.
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  it('searches names and aliases and resets the empty state', async () => {
    await renderCharactersRoute();

    expect(screen.getByText('7 of 7 characters')).toBeTruthy();
    expect(screen.getByText('Twilight Sparkle')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('character-search'), 'twilight');
    expect(screen.getByText('1 of 7 characters')).toBeTruthy();
    expect(screen.queryByText('No characters match these filters')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('character-search'), 'zzz');
    expect(screen.getByText('0 of 7 characters')).toBeTruthy();
    expect(screen.getByText('No characters match these filters')).toBeTruthy();

    await fireEvent.press(screen.getByText('Reset filters'));
    expect(screen.getByText('7 of 7 characters')).toBeTruthy();
    expect(screen.getByTestId('character-search').props.value).toBe('');
  });

  it('uses compact header copy and jumps by initial', async () => {
    await renderCharactersRoute();

    expect(screen.getByText('7 characters')).toBeTruthy();
    expect(screen.getByTestId('character-search').props.placeholder).toBe(
      'Name or alias',
    );
    expect(screen.getByTestId('alphabet-jump').props.accessibilityLabel).toBe(
      'Jump to character initial',
    );
    expect(screen.getByTestId('alphabet-T')).toBeTruthy();
    expect(screen.queryByTestId('alphabet-X')).toBeNull();

    await fireEvent.press(screen.getByTestId('character-sort'));
    expect(screen.queryByTestId('alphabet-jump')).toBeNull();
  });

  it('filters by owned and missing pages and toggles the sort', async () => {
    await renderCharactersRoute();

    expectToggle('character-ownership-all', true);
    await fireEvent.press(screen.getByTestId('character-ownership-owned'));
    expectToggle('character-ownership-owned', true);
    expectToggle('character-ownership-all', false);
    expect(screen.getByText('3 of 7 characters')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('character-ownership-missing'));
    expectToggle('character-ownership-missing', true);
    expect(screen.getByText('4 of 7 characters')).toBeTruthy();

    expect(
      screen.getByTestId('character-sort').props.accessibilityLabel,
    ).toContain('Name A to Z');
    await fireEvent.press(screen.getByTestId('character-sort'));
    expect(
      screen.getByTestId('character-sort').props.accessibilityLabel,
    ).toContain('Most printings');
  });
});
