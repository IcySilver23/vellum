import { characterRowPitch } from '@/components/catalog/CharacterTile';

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

describe('characterRowPitch', () => {
  it('matches the two-column portrait and name row at a 288 px content width', () => {
    expect(characterRowPitch(288)).toBeCloseTo(257.536, 3);
  });

  it('grows with the width and always reserves the name block', () => {
    expect(characterRowPitch(358)).toBeCloseTo(304.576, 3);
  });
});
