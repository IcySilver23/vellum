import { CharacterIndex } from '@/components/characters/CharacterIndex';
import { DetailHeader } from '@/components/layout/Headers';
import { countLabel } from '@/domain/format';

export default function CharactersScreen() {
  return (
    <CharacterIndex
      padBottom
      top={(count) => (
        <DetailHeader title="Characters" subtitle={countLabel(count, 'character')} />
      )}
    />
  );
}
