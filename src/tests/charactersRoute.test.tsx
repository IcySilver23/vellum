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

const expoRouter = jest.requireMock('expo-router') as {
  router: { push: jest.Mock; replace: jest.Mock };
};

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
  const actual =
    jest.requireActual<typeof import('@/components/catalog/CharacterTile')>(
      '@/components/catalog/CharacterTile',
    );
  const { Pressable, Text } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    ...actual,
    CharacterTile: ({
      page,
      onOpen,
    }: {
      page: { id: string; name: string };
      onOpen(): void;
    }) => (
      <Pressable testID={`character-${page.id}`} onPress={onOpen}>
        <Text>{page.name}</Text>
      </Pressable>
    ),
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

describe('characters route', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    expoRouter.router.push.mockClear();
    publishCatalogDataset(DEMO_CATALOG_DATASET);
  });

  afterEach(async () => {
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
    publishCatalogDataset(MLP_CATALOG_DATASET);
  });

  it('shows character pictures without the old search and filter controls', async () => {
    await renderCharactersRoute();

    expect(screen.getByText('7 characters')).toBeTruthy();
    expect(screen.getAllByTestId(/^character-/)).toHaveLength(7);
    expect(screen.queryByTestId('character-search')).toBeNull();
    expect(screen.queryByTestId('character-ownership')).toBeNull();
    expect(screen.queryByTestId('alphabet-jump')).toBeNull();
    expect(screen.queryByTestId('character-sort')).toBeNull();
  });

  it('opens the character card list from a picture', async () => {
    await renderCharactersRoute();

    await fireEvent.press(screen.getByTestId('character-ch-pinkie'));

    expect(expoRouter.router.push).toHaveBeenCalledWith({
      pathname: '/character/[id]',
      params: { id: 'ch-pinkie' },
    });
  });
});
