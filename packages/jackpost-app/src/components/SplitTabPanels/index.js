import React, { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import classnames from 'classnames';
import RequestTabPanel from 'components/RequestTabPanel';
import TabPanelErrorBoundary from 'components/RequestTabPanel/TabPanelErrorBoundary';
import { focusTab } from 'providers/ReduxStore/slices/tabs';
import { PaneTabContext, PaneActiveContext } from 'providers/PaneTab';
import { selectActiveTabUid, selectSplitTabUid, selectSplitSide } from 'src/selectors/tab';
import StyledWrapper from './StyledWrapper';

const MIN_PANE_PERCENT = 20;
const DEFAULT_PANE_PERCENT = 50;

const clampPercent = (value) => Math.min(100 - MIN_PANE_PERCENT, Math.max(MIN_PANE_PERCENT, value));

const Pane = ({ tabUid, isActive, style }) => {
  const dispatch = useDispatch();

  // Клик в неактивной панели переводит фокус на её вкладку; сами панели остаются на местах
  const onMouseDownCapture = () => {
    if (!isActive) dispatch(focusTab({ uid: tabUid }));
  };

  return (
    <PaneTabContext.Provider value={tabUid}>
      <PaneActiveContext.Provider value={isActive}>
        <div
          className={classnames('split-pane relative flex flex-col overflow-hidden', { active: isActive })}
          style={style}
          onMouseDownCapture={onMouseDownCapture}
          data-testid="split-pane"
        >
          <TabPanelErrorBoundary key={tabUid} tabUid={tabUid}>
            <RequestTabPanel key={tabUid} />
          </TabPanelErrorBoundary>
        </div>
      </PaneActiveContext.Provider>
    </PaneTabContext.Provider>
  );
};

// Без сплита рендерит одну панель активной вкладки, как раньше; со сплитом — две рядом
const SplitTabPanels = () => {
  const activeTabUid = useSelector(selectActiveTabUid);
  const splitTabUid = useSelector(selectSplitTabUid);
  const splitSide = useSelector(selectSplitSide);
  const containerRef = useRef(null);
  const [leftPercent, setLeftPercent] = useState(DEFAULT_PANE_PERCENT);

  const onDividerMouseDown = useCallback((event) => {
    event.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const onMouseMove = (moveEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0) setLeftPercent(clampPercent(((moveEvent.clientX - rect.left) / rect.width) * 100));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
    };
    document.body.style.cursor = 'col-resize';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, []);

  if (!splitTabUid) {
    return (
      <TabPanelErrorBoundary key={activeTabUid} tabUid={activeTabUid}>
        <RequestTabPanel key={activeTabUid} />
      </TabPanelErrorBoundary>
    );
  }

  const leftUid = splitSide === 'right' ? activeTabUid : splitTabUid;
  const rightUid = splitSide === 'right' ? splitTabUid : activeTabUid;

  return (
    <StyledWrapper ref={containerRef} className="flex flex-grow overflow-hidden">
      <Pane tabUid={leftUid} isActive={leftUid === activeTabUid} style={{ width: `${leftPercent}%` }} />
      <div
        className="split-divider"
        role="separator"
        aria-orientation="vertical"
        onMouseDown={onDividerMouseDown}
        onDoubleClick={() => setLeftPercent(DEFAULT_PANE_PERCENT)}
      />
      <Pane tabUid={rightUid} isActive={rightUid === activeTabUid} style={{ width: `${100 - leftPercent}%` }} />
    </StyledWrapper>
  );
};

export default SplitTabPanels;
