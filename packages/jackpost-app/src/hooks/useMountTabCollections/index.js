import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { mountCollection } from 'providers/ReduxStore/slices/collections/actions';

/** Коллекции, у которых открыты вкладки запросов, но файлы ещё не загружены. */
export const getCollectionsToMount = (tabs, collections, skipUids = []) => {
  const wanted = new Set(tabs.filter((tab) => tab.pathname).map((tab) => tab.collectionUid));

  return collections.filter(
    (collection) =>
      wanted.has(collection.uid)
      && !skipUids.includes(collection.uid)
      && collection.pathname
      && (!collection.mountStatus || collection.mountStatus === 'unmounted')
  );
};

// После перезапуска вкладки восстанавливаются из всех коллекций, а загружается только активная.
const useMountTabCollections = () => {
  const dispatch = useDispatch();
  const tabs = useSelector((state) => state.tabs.tabs);
  const collections = useSelector((state) => state.collections.collections);
  const workspaces = useSelector((state) => state.workspaces.workspaces);
  const attempted = useRef(new Set());

  useEffect(() => {
    const scratchUids = workspaces.map((workspace) => workspace.scratchCollectionUid).filter(Boolean);

    getCollectionsToMount(tabs, collections, [...scratchUids, ...attempted.current]).forEach((collection) => {
      // Одна попытка на коллекцию: при ошибке статус вернётся в unmounted и без этого был бы цикл
      attempted.current.add(collection.uid);
      dispatch(
        mountCollection({
          collectionUid: collection.uid,
          collectionPathname: collection.pathname,
          jackpostConfig: collection.jackpostConfig,
          skipTabRestore: true
        })
      ).catch(() => console.error('Failed to mount collection for open tab:', collection.pathname));
    });
  }, [tabs, collections, workspaces, dispatch]);
};

export default useMountTabCollections;
