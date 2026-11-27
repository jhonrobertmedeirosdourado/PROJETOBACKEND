const { parsePagination, parseFields, parseBoolean, parseIdList } = require('../src/utils/query');

describe('utils/query', () => {
  test('parsePagination usa os padrões', () => {
    expect(parsePagination({})).toEqual({ limit: 12, page: 1, offset: 0 });
  });

  test('parsePagination calcula o offset e aceita limit=-1', () => {
    expect(parsePagination({ limit: '10', page: '3' }).offset).toBe(20);
    expect(parsePagination({ limit: '-1', page: '5' }).offset).toBe(0);
  });

  test('parsePagination rejeita valores inválidos', () => {
    expect(() => parsePagination({ limit: 'abc' })).toThrow();
    expect(() => parsePagination({ limit: '0' })).toThrow();
    expect(() => parsePagination({ page: '0' })).toThrow();
  });

  test('parseFields valida contra a lista permitida', () => {
    expect(parseFields({ fields: 'name,slug' }, ['name', 'slug'])).toEqual(['name', 'slug']);
    expect(parseFields({}, ['name'])).toBeNull();
    expect(() => parseFields({ fields: 'password' }, ['name'])).toThrow();
  });

  test('parseBoolean e parseIdList', () => {
    expect(parseBoolean('true', 'x')).toBe(true);
    expect(parseBoolean(0, 'x')).toBe(false);
    expect(() => parseBoolean('talvez', 'x')).toThrow();
    expect(parseIdList('15,24,15', 'ids')).toEqual([15, 24]);
    expect(() => parseIdList('1,abc', 'ids')).toThrow();
  });
});
