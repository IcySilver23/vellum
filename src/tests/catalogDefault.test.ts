import { catalogDiagnostics } from '@/repositories/catalogStore';

describe('default catalog', () => {
  it('ships every sourced line with its community card list, plus the promo set', () => {
    const diagnostics = catalogDiagnostics();
    expect(diagnostics.meta).toMatchObject({
      datasetId: 'kayou-mlp',
      provenance: 'published',
    });
    expect(diagnostics.stats).toMatchObject({
      sets: 23,
      editions: 7,
      identities: 723,
      printings: 2921,
      rejected: 0,
    });
    expect(diagnostics.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });
});
