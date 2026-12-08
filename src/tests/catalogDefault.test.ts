import { catalogDiagnostics } from '@/repositories/catalogStore';

describe('default catalog', () => {
  it('ships every sourced line with its card list, the promo set and the Chinese sets', () => {
    const diagnostics = catalogDiagnostics();
    expect(diagnostics.meta).toMatchObject({
      datasetId: 'kayou-mlp',
      provenance: 'published',
    });
    expect(diagnostics.stats).toMatchObject({
      sets: 66,
      editions: 19,
      identities: 1115,
      printings: 7444,
      rejected: 0,
    });
    expect(diagnostics.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
  });
});
