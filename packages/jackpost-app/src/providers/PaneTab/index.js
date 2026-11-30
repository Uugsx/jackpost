import { createContext, useContext } from 'react';
import { useSelector } from 'react-redux';
import { selectActiveTabUid, selectTabByUid } from 'src/selectors/tab';

// Вкладка, которую показывает панель сплита. Вне панели (null) — глобально активная вкладка.
export const PaneTabContext = createContext(null);

// false — панель сплита не в фокусе: её горячие клавиши не регистрируются
export const PaneActiveContext = createContext(true);

export const useIsActivePane = () => useContext(PaneActiveContext);

// true внутри половины сплита: панель узкая, поэтому ответ всегда под запросом
export const PaneInSplitContext = createContext(false);

export const useIsInSplitPane = () => useContext(PaneInSplitContext);

export const useIsVerticalLayout = () => {
  const inSplitPane = useContext(PaneInSplitContext);
  const orientation = useSelector((state) => state.app.preferences?.layout?.responsePaneOrientation);
  return inSplitPane || orientation === 'vertical';
};

export const useActiveTabUid = () => {
  const paneTabUid = useContext(PaneTabContext);
  const activeTabUid = useSelector(selectActiveTabUid);
  return paneTabUid || activeTabUid;
};

export const useActiveTab = () => {
  const tabUid = useActiveTabUid();
  return useSelector((state) => selectTabByUid(state, tabUid));
};
