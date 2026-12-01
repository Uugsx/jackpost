import reducer, { addTab, focusTab, openTabInSplit, closeSplit, closeTabs, syncTabUid } from 'providers/ReduxStore/slices/tabs';
import { selectSplitTabUid } from 'src/selectors/tab';

const openRequest = (state, uid, collectionUid = 'col-1') => reducer(state, addTab({
  uid,
  collectionUid,
  type: 'http-request',
  pathname: `/c/${uid}.yml`,
  preview: false
}));

const withTwoRequests = () => openRequest(openRequest(undefined, 'a', 'col-1'), 'b', 'col-2');

describe('сплит вкладок', () => {
  it('открывает неактивную вкладку во второй панели', () => {
    let state = withTwoRequests();
    expect(state.activeTabUid).toBe('b');
    state = reducer(state, openTabInSplit({ uid: 'a' }));
    expect(state.splitTabUid).toBe('a');
    expect(state.splitSide).toBe('right');
  });

  it('не открывает в сплите активную или несуществующую вкладку', () => {
    let state = withTwoRequests();
    state = reducer(state, openTabInSplit({ uid: 'b' }));
    expect(state.splitTabUid).toBeNull();
    state = reducer(state, openTabInSplit({ uid: 'missing' }));
    expect(state.splitTabUid).toBeNull();
  });

  it('фокус на вкладку второй панели меняет роли панелей, сохраняя их места', () => {
    let state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    state = reducer(state, focusTab({ uid: 'a' }));
    expect(state.activeTabUid).toBe('a');
    expect(state.splitTabUid).toBe('b');
    expect(state.splitSide).toBe('left');
  });

  it('закрытие активной вкладки отдаёт экран вкладке второй панели', () => {
    let state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    state = reducer(state, closeTabs({ tabUids: ['b'] }));
    expect(state.activeTabUid).toBe('a');
    expect(state.splitTabUid).toBeNull();
  });

  it('закрытие вкладки второй панели выключает сплит', () => {
    let state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    state = reducer(state, closeTabs({ tabUids: ['a'] }));
    expect(state.activeTabUid).toBe('b');
    expect(state.splitTabUid).toBeNull();
  });

  it('closeSplit выключает сплит', () => {
    let state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    state = reducer(state, closeSplit());
    expect(state.splitTabUid).toBeNull();
  });

  it('syncTabUid переносит uid вкладки второй панели', () => {
    let state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    state = reducer(state, syncTabUid({ oldUid: 'a', newUid: 'a2' }));
    expect(state.splitTabUid).toBe('a2');
  });

  it('selectSplitTabUid скрывает устаревший сплит', () => {
    const state = reducer(withTwoRequests(), openTabInSplit({ uid: 'a' }));
    expect(selectSplitTabUid({ tabs: state })).toBe('a');
    expect(selectSplitTabUid({ tabs: { ...state, tabs: state.tabs.filter((t) => t.uid !== 'a') } })).toBeNull();
  });
});

describe('предпросмотр вкладок', () => {
  const openPreview = (state, uid) => reducer(state, addTab({ uid, collectionUid: 'col-1', type: 'http-request', pathname: `/c/${uid}.yml` }));

  it('новый предпросмотр вытесняет прежний', () => {
    const state = openPreview(openPreview(undefined, 'a'), 'b');
    expect(state.tabs.map((t) => t.uid)).toEqual(['b']);
  });

  it('постоянная вкладка открывается рядом с предпросмотром, не вытесняя его', () => {
    const state = openRequest(openPreview(undefined, 'a'), 'b');
    expect(state.tabs.map((t) => t.uid)).toEqual(['a', 'b']);
    expect(state.activeTabUid).toBe('b');
  });
});
