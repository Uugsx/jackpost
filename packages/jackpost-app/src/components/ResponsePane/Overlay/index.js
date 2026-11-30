import React from 'react';
import { IconRefresh } from '@tabler/icons';
import { useDispatch } from 'react-redux';
import { cancelRequest } from 'providers/ReduxStore/slices/collections/actions';
import StopWatch from '../../StopWatch';
import StyledWrapper from './StyledWrapper';
import Button from 'ui/Button/index';
import { useIsVerticalLayout } from 'providers/PaneTab';

const ResponseLoadingOverlay = ({ item, collection }) => {
  const dispatch = useDispatch();
  const isVerticalLayout = useIsVerticalLayout();

  const handleCancelRequest = () => {
    dispatch(cancelRequest(item.cancelTokenUid, item, collection));
  };

  return (
    <StyledWrapper className={`w-full ${isVerticalLayout ? 'vertical-layout' : ''}`}>
      <div className="overlay">
        <div style={{ marginBottom: 15, fontSize: 26 }}>
          <div style={{ display: 'inline-block', fontSize: 20, marginLeft: 5, marginRight: 5 }}>
            <StopWatch startTime={item?.requestStartTime} />
          </div>
        </div>
        <IconRefresh size={24} className="loading-icon" />
        <Button
          color="secondary"
          size="sm"
          onClick={handleCancelRequest}
          className="mt-4"
        >
          Cancel Request
        </Button>
      </div>
    </StyledWrapper>
  );
};

export default ResponseLoadingOverlay;
