import { getCollectionsToMount } from './index';

jest.mock('providers/ReduxStore/slices/collections/actions', () => ({ mountCollection: jest.fn() }));

describe('getCollectionsToMount', () => {
  const collection = (uid, mountStatus) => ({ uid, pathname: `/c/${uid}`, mountStatus });
  const tab = (collectionUid, pathname = '/c/x.yml') => ({ collectionUid, pathname });

  it('берёт только незагруженные коллекции с открытыми вкладками запросов', () => {
    const collections = [collection('a'), collection('b', 'unmounted'), collection('c', 'mounted'), collection('d', 'mounting'), collection('e')];
    const tabs = [tab('a'), tab('b'), tab('c'), tab('d'), tab('e', null)];
    expect(getCollectionsToMount(tabs, collections).map((c) => c.uid)).toEqual(['a', 'b']);
  });

  it('пропускает исключённые', () => {
    expect(getCollectionsToMount([tab('a')], [collection('a')], ['a'])).toEqual([]);
  });
});
