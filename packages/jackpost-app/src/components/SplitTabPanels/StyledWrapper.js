import styled from 'styled-components';

const StyledWrapper = styled.div`
  height: 100%;

  .split-pane {
    height: 100%;
    min-width: 0;
    border-top: solid 2px transparent;

    &.active {
      border-top-color: ${(props) => props.theme.colors.accent};
    }
  }

  .split-divider {
    flex: 0 0 5px;
    cursor: col-resize;
    border-left: solid 1px ${(props) => props.theme.requestTabPanel.dragbar.border};

    &:hover {
      border-left-color: ${(props) => props.theme.requestTabPanel.dragbar.activeBorder};
    }
  }
`;

export default StyledWrapper;
