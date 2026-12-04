import { DemoBadge } from '@/components/ui/Panel';
import { provenanceLabel } from '@/domain/provenance';
import { currentCatalogMeta } from '@/repositories/catalogRepository';

/** Labels the catalog the screens are actually reading, never a hardcoded "demo". */
export function CatalogBadge() {
  const meta = currentCatalogMeta();
  return <DemoBadge label={meta ? provenanceLabel(meta.provenance) : 'No catalog'} />;
}
