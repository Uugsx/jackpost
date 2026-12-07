import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import classnames from 'classnames';
import { IconChevronRight, IconChevronLeft, IconLayoutColumns } from '@tabler/icons';
import isEqual from 'lodash/isEqual';
import { useSelector, useDispatch } from 'react-redux';
import { focusTab, reorderTabs, openTabInSplit, closeSplit, NON_CLOSABLE_TAB_TYPES } from 'providers/ReduxStore/slices/tabs';
import { revealTabInSidebar } from 'providers/ReduxStore/slices/collections/actions';
import NewRequest from 'components/Sidebar/NewRequest';
import CollectionHeader from './CollectionHeader';
import RequestTab from './RequestTab';
import StyledWrapper from './StyledWrapper';
import DraggableTab from './DraggableTab';
import CreateTransientRequest from 'components/CreateTransientRequest';
import ActionIcon from 'ui/ActionIcon/index';
import useMountTabCollections from 'hooks/useMountTabCollections';
import { selectCollectionByUid, selectCollections, selectActiveWorkspace } from 'src/selectors/collections';
import { findCollectionByUid, getWorkspaceCollections } from 'utils/collections';
import { selectActiveTab, selectActiveTabUid, selectTabs, selectSplitTabUid } from 'src/selectors/tab';

const RequestTabs = () => {
  const dispatch = useDispatch();
  const tabsRef = useRef();
  const scrollContainerRef = useRef();
  const collectionTabsRef = useRef();
  const [newRequestModalOpen, setNewRequestModalOpen] = useState(false);
  const [tabOverflowStates, setTabOverflowStates] = useState({});
  const [showChevrons, setShowChevrons] = useState(false);
  const activeTabUid = useSelector(selectActiveTabUid);
  const activeTab = useSelector(selectActiveTab);
  useMountTabCollections();
  const activeCollection = useSelector((state) => selectCollectionByUid(state, activeTab?.collectionUid));
  const splitTabUid = useSelector(selectSplitTabUid);
  const collections = useSelector(selectCollections);
  const allTabs = useSelector(selectTabs);
  // Коллекции текущего рабочего пространства (вместе со scratch): их вкладки идут одной полосой
  const workspaceCollectionUids = useSelector((state) => {
    const activeWorkspace = selectActiveWorkspace(state);
    const uids = getWorkspaceCollections({
      collections: selectCollections(state),
      workspaces: state.workspaces.workspaces,
      activeWorkspace
    }).map((c) => c.uid);
    if (activeWorkspace?.scratchCollectionUid) uids.push(activeWorkspace.scratchCollectionUid);
    return uids;
  }, isEqual);
  const collectionRequestTabs = useMemo(() => {
    const visibleCollectionUids = new Set(workspaceCollectionUids);
    if (activeTab) visibleCollectionUids.add(activeTab.collectionUid);
    // Обзор и окружения рабочего пространства не закрываются — в полосе они только пока открыты
    return allTabs.filter((t) => visibleCollectionUids.has(t.collectionUid)
      && findCollectionByUid(collections, t.collectionUid)
      && (!NON_CLOSABLE_TAB_TYPES.includes(t.type) || t.uid === activeTabUid || t.uid === splitTabUid));
  }, [allTabs, workspaceCollectionUids, activeTab, activeTabUid, splitTabUid, collections]);
  const activeWorkspace = useSelector(selectActiveWorkspace);
  const getTabCollectionName = (tab) => (tab.collectionUid === activeWorkspace?.scratchCollectionUid
    ? activeWorkspace.name
    : findCollectionByUid(collections, tab.collectionUid)?.name);
  const hasSeveralCollections = useMemo(
    () => new Set(collectionRequestTabs.map((t) => t.collectionUid)).size > 1,
    [collectionRequestTabs]
  );
  const leftSidebarWidth = useSelector((state) => state.app.leftSidebarWidth);
  const sidebarCollapsed = useSelector((state) => state.app.sidebarCollapsed);
  const screenWidth = useSelector((state) => state.app.screenWidth);
  const isScratchCollection = useSelector((state) =>
    activeCollection ? state.workspaces.workspaces.some((w) => w.scratchCollectionUid === activeCollection.uid) : false
  );

  const createSetHasOverflow = useCallback((tabUid) => {
    return (hasOverflow) => {
      setTabOverflowStates((prev) => {
        if (prev[tabUid] === hasOverflow) {
          return prev;
        }
        return {
          ...prev,
          [tabUid]: hasOverflow
        };
      });
    };
  }, []);

  useEffect(() => {
    if (!activeTabUid || !activeTab) return;

    const checkOverflow = () => {
      if (tabsRef.current && scrollContainerRef.current) {
        const hasOverflow = tabsRef.current.scrollWidth > scrollContainerRef.current.clientWidth + 1;
        setShowChevrons(hasOverflow);
      }
    };

    checkOverflow();
    const resizeObserver = new ResizeObserver(checkOverflow);
    if (scrollContainerRef.current) {
      resizeObserver.observe(scrollContainerRef.current);
    }

    return () => resizeObserver.disconnect();
  }, [activeTabUid, activeTab, collectionRequestTabs.length, screenWidth, leftSidebarWidth, sidebarCollapsed]);

  useEffect(() => {
    const activeTabElement = tabsRef.current?.querySelector('.request-tab.active');
    if (typeof activeTabElement?.scrollIntoView !== 'function') return;

    activeTabElement.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [activeTabUid]);

  const getTabClassname = (tab) => {
    return classnames('request-tab select-none', {
      'active': tab.uid === activeTabUid,
      'in-split': tab.uid === splitTabUid,
      'has-overflow': tabOverflowStates[tab.uid]
    });
  };

  const handleClick = (tab) => {
    const isAlreadyActive = tab.uid === activeTabUid;

    dispatch(
      focusTab({
        uid: tab.uid
      })
    );

    if (isAlreadyActive) {
      dispatch(revealTabInSidebar(tab.uid));
    }
  };

  // Включает сплит с последней из остальных вкладок или выключает его
  const toggleSplit = () => {
    if (splitTabUid) {
      dispatch(closeSplit());
      return;
    }
    const otherTab = [...collectionRequestTabs].reverse().find((t) => t.uid !== activeTabUid);
    if (otherTab) dispatch(openTabInSplit({ uid: otherTab.uid }));
  };

  if (!activeTabUid) {
    return null;
  }

  const effectiveSidebarWidth = sidebarCollapsed ? 0 : leftSidebarWidth;
  const maxTablistWidth = screenWidth - effectiveSidebarWidth - 150;

  const leftSlide = () => {
    scrollContainerRef.current?.scrollBy({
      left: -120,
      behavior: 'smooth'
    });
  };

  const rightSlide = () => {
    scrollContainerRef.current?.scrollBy({
      left: 120,
      behavior: 'smooth'
    });
  };

  // Todo: Must support ephemeral requests
  return (
    <StyledWrapper>
      {newRequestModalOpen && (
        <NewRequest collectionUid={activeCollection?.uid} onClose={() => setNewRequestModalOpen(false)} />
      )}
      {collectionRequestTabs && collectionRequestTabs.length ? (
        <>
          {activeCollection && (
            <CollectionHeader
              collection={activeCollection}
              isScratchCollection={isScratchCollection}
            />
          )}
          <div className="flex items-center gap-2 pl-2" ref={collectionTabsRef}>
            <div className={classnames('scroll-chevrons', { hidden: !showChevrons })}>
              <ActionIcon size="lg" onClick={leftSlide} aria-label="Left Chevron" style={{ marginBottom: '3px' }}>
                <IconChevronLeft size={18} strokeWidth={1.5} />
              </ActionIcon>
            </div>
            {/* Moved to post mvp */}
            {/* <li className="select-none new-tab mr-1" onClick={createNewTab}>
              <div className="flex items-center home-icon-container">
                <IconHome2 size={18} strokeWidth={1.5}/>
              </div>
            </li> */}
            <div className="tabs-scroll-container" style={{ maxWidth: maxTablistWidth }} ref={scrollContainerRef}>
              <ul role="tablist" ref={tabsRef}>
                {collectionRequestTabs && collectionRequestTabs.length
                  ? collectionRequestTabs.map((tab, index) => {
                      return (
                        <DraggableTab
                          key={tab.uid}
                          id={tab.uid}
                          index={index}
                          onMoveTab={(source, target) => {
                            dispatch(reorderTabs({
                              sourceUid: source,
                              targetUid: target
                            }));
                          }}
                          className={getTabClassname(tab)}
                          active={tab.uid === activeTabUid}
                          onClick={() => handleClick(tab)}
                          collectionName={hasSeveralCollections ? getTabCollectionName(tab) : undefined}
                        >
                          <RequestTab
                            collectionRequestTabs={collectionRequestTabs}
                            tabIndex={index}
                            key={tab.uid}
                            tab={tab}
                            collection={findCollectionByUid(collections, tab.collectionUid)}
                            folderUid={tab.folderUid}
                            hasOverflow={tabOverflowStates[tab.uid]}
                            setHasOverflow={createSetHasOverflow(tab.uid)}
                            dropdownContainerRef={collectionTabsRef}
                          />
                        </DraggableTab>
                      );
                    })
                  : null}
              </ul>
            </div>

            {activeCollection && (
              <CreateTransientRequest collectionUid={activeCollection.uid} />
            )}

            <ActionIcon
              size="lg"
              onClick={toggleSplit}
              disabled={!splitTabUid && collectionRequestTabs.length < 2}
              className={classnames('split-toggle', { active: Boolean(splitTabUid) })}
              label={splitTabUid ? 'Close Split' : 'Split View'}
              data-testid="split-toggle"
            >
              <IconLayoutColumns size={18} strokeWidth={1.5} />
            </ActionIcon>

            <div className={classnames('scroll-chevrons', { hidden: !showChevrons })}>
              <ActionIcon size="lg" onClick={rightSlide} aria-label="Right Chevron" style={{ marginBottom: '3px' }}>
                <IconChevronRight size={18} strokeWidth={1.5} />
              </ActionIcon>
            </div>
            {/* Moved to post mvp */}
            {/* <li className="select-none new-tab choose-request">
                <div className="flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
                  </svg>
                </div>
              </li> */}
          </div>
        </>
      ) : null}
    </StyledWrapper>
  );
};

export default RequestTabs;
