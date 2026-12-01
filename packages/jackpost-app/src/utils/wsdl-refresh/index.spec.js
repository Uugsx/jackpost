import { mergeXmlValues, flattenRequests } from './index';

describe('wsdl-refresh', () => {
  const fresh = '<e><b><a>string</a><c>0</c><d>new</d></b></e>';

  it('keeps values typed by the user', () => {
    const old = '<e><b><a>hello</a><c>42</c></b></e>';
    const out = mergeXmlValues(old, fresh);
    expect(out).toContain('<a>hello</a>');
    expect(out).toContain('<c>42</c>');
    expect(out).toContain('<d>new</d>');
  });

  it('returns fresh xml when old xml is broken', () => {
    expect(mergeXmlValues('<e><b>', fresh)).toBe(fresh);
  });

  it('returns fresh xml when nothing was customised', () => {
    expect(mergeXmlValues(fresh, fresh)).toBe(fresh);
  });

  it('flattens requests with folder keys', () => {
    const r = flattenRequests([{ type: 'folder', name: 'S', items: [{ type: 'http-request', name: 'op' }] }]);
    expect(r[0].key).toBe('S/op');
    expect(r[0].folderKey).toBe('S');
  });
});

describe('resolveWsdlUrl', () => {
  const { resolveWsdlUrl } = require('./index');
  it('берёт сохранённый адрес', () => {
    expect(resolveWsdlUrl('http://a/s?wsdl', 'http://b/x')).toBe('http://a/s?wsdl');
  });
  it('строит адрес из URL запроса', () => {
    expect(resolveWsdlUrl(null, 'http://ws.dpd.ru:80/services/calculator2')).toBe('http://ws.dpd.ru/services/calculator2?wsdl');
    expect(resolveWsdlUrl(null, 'https://h:8443/svc?x=1#a')).toBe('https://h:8443/svc?wsdl');
  });
  it('не строит адрес из переменных и не-http', () => {
    expect(resolveWsdlUrl(null, '{{baseUrl}}/svc')).toBeNull();
    expect(resolveWsdlUrl(null, 'ftp://h/svc')).toBeNull();
    expect(resolveWsdlUrl(null, '')).toBeNull();
  });
});

describe('findFreshRequestMatch', () => {
  const { findFreshRequestMatch, getSoapOperationName } = require('./index');
  const xml = (op) => `<soapenv:Envelope><soapenv:Header/><soapenv:Body><!--c--><ns:${op}><a/></ns:${op}></soapenv:Body></soapenv:Envelope>`;
  const fresh = [
    { key: 'B12/getServiceCost3/Request 1', folderKey: 'B12/getServiceCost3', item: { request: { body: { xml: xml('getServiceCost3') } } } },
    { key: 'B11/getServiceCost3/Request 1', folderKey: 'B11/getServiceCost3', item: { request: { body: { xml: xml('getServiceCost3') } } } },
    { key: 'B11/getServiceCost/Request 1', folderKey: 'B11/getServiceCost', item: { request: { body: { xml: xml('getServiceCost') } } } }
  ];

  it('достаёт имя операции из XML', () => {
    expect(getSoapOperationName(xml('getServiceCost3'))).toBe('getServiceCost3');
    expect(getSoapOperationName('<x/>')).toBeNull();
  });

  it('находит операцию по XML и биндингу, когда пути не совпадают', () => {
    const entry = { key: 'Расчёт/B11/getServiceCost3/Запрос 1', folderKey: 'Расчёт/B11/getServiceCost3', item: { request: { body: { xml: xml('getServiceCost3') } } } };
    expect(findFreshRequestMatch(entry, fresh, 'Request 1')).toBe(fresh[1]);
  });

  it('берёт операцию из имени папки, если XML пустой', () => {
    const entry = { key: 'X/getServiceCost/Запрос', folderKey: 'X/getServiceCost', item: { request: { body: { xml: '' } } } };
    expect(findFreshRequestMatch(entry, fresh, 'Request 1')).toBe(fresh[2]);
  });
});
