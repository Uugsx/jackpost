import React from 'react';
import { useDrag, useDrop } from 'react-dnd';

const DraggableTab = ({ id, onMoveTab, index, children, className, onClick, active, collectionName }) => {
  const ref = React.useRef(null);

  const [{ handlerId, isOver }, drop] = useDrop({
    accept: 'tab',
    hover(item, monitor) {
      onMoveTab(item.id, id);
    },
    collect: (monitor) => ({
      handlerId: monitor.getHandlerId(),
      isOver: monitor.isOver()
    })
  });

  const [{ isDragging }, drag] = useDrag({
    type: 'tab',
    item: () => {
      return { id, index };
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    }),
    options: {
      dropEffect: 'move'
    }
  });

  drag(drop(ref));

  return (
    <li
      className={collectionName ? `${className} with-collection` : className}
      title={collectionName}
      ref={ref}
      role="tab"
      aria-selected={active}
      data-testid="request-tab"
      style={{ opacity: isDragging || isOver ? 0 : 1 }}
      onClick={onClick}
      data-handler-id={handlerId}
    >
      {collectionName && <span className="tab-collection-name">{collectionName}</span>}
      {children}
    </li>
  );
};

export default DraggableTab;
