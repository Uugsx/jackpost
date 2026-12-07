import { substituteInXml, substituteInUrl, getVariableNames } from './index';

describe('substitute-variables', () => {
  it('заменяет значения тегов с префиксом и без, остальное не трогает', () => {
    const xml = '<a><ns:clientKey>ABC</ns:clientKey><clientNumber>1</clientNumber><other>1</other><!--<clientNumber>2</clientNumber>--></a>';
    const result = substituteInXml(xml, ['clientNumber', 'clientKey']);
    expect(result.xml).toBe('<a><ns:clientKey>{{clientKey}}</ns:clientKey><clientNumber>{{clientNumber}}</clientNumber><other>1</other><!--<clientNumber>2</clientNumber>--></a>');
    expect(result.count).toBe(2);
  });

  it('пропускает пустые, вложенные, самозакрытые и уже подставленные теги', () => {
    const xml = '<id/><id> </id><id><v>1</v></id><id>{{x}}</id>';
    expect(substituteInXml(xml, ['id'])).toEqual({ xml, count: 0 });
  });

  it('заменяет хост по значению из любого окружения', () => {
    const environments = [{ variables: [{ name: 'host', value: 'ws.dpd.ru' }] }, { variables: [{ name: 'host', value: 'wstest.dpd.ru' }] }];
    expect(substituteInUrl('http://wstest.dpd.ru/services/order2', ['host'], environments).url).toBe('http://{{host}}/services/order2');
    expect(substituteInUrl('http://example.com/x', ['host'], environments).count).toBe(0);
  });

  it('не берёт выключенные переменные', () => {
    expect(getVariableNames([{ variables: [{ name: 'a' }, { name: 'b', enabled: false }] }, undefined])).toEqual(['a']);
  });
});
