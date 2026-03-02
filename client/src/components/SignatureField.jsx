import { Rnd } from 'react-rnd';

export default function SignatureField({
  field,
  isEditable = false,
  isSelected = false,
  onSelect,
  onUpdate,
}) {
  // Get field display info
  const getFieldDisplay = () => {
    switch (field.type) {
      case 'signature':
        return { text: field.label || 'Sign here', icon: '✍️' };
      case 'date':
        return { text: field.label || 'Date', icon: '📅' };
      case 'text':
        return { text: field.label || 'Text', icon: '📝' };
      case 'checkbox':
        return { text: '', icon: '☐' };
      case 'initials':
        return { text: field.label || 'Initials', icon: '🔤' };
      default:
        return { text: field.label || 'Field', icon: '📄' };
    }
  };

  const display = getFieldDisplay();

  // Different styles for different field types
  const getFieldStyle = () => {
    const baseStyle = {
      border: isSelected ? '2px solid #3b82f6' : '2px dashed #94a3b8',
      backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.15)' : 'rgba(148, 163, 184, 0.15)',
      cursor: isEditable ? 'move' : 'pointer',
      zIndex: isSelected ? 100 : 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    };

    switch (field.type) {
      case 'checkbox':
        return { ...baseStyle, fontSize: '24px', backgroundColor: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.9)' };
      case 'date':
      case 'text':
        return { ...baseStyle, fontSize: '14px', color: '#64748b' };
      case 'initials':
        return { ...baseStyle, fontSize: '16px', fontWeight: 'bold', color: '#64748b' };
      default:
        return { ...baseStyle, fontSize: '12px', color: '#64748b' };
    }
  };

  if (!isEditable) {
    // View mode - show filled values
    if (field.type === 'checkbox') {
      return (
        <div
          style={{
            position: 'absolute',
            left: field.x,
            top: field.y,
            width: field.width,
            height: field.height,
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            cursor: 'pointer',
          }}
          className="hover:bg-blue-50"
          onClick={() => onSelect?.(field)}
        >
          {field.value ? '☑️' : '☐'}
        </div>
      );
    }

    return (
      <div
        style={{
          position: 'absolute',
          left: field.x,
          top: field.y,
          width: field.width,
          height: field.height,
          zIndex: 2,
          border: '1px dashed #ccc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          cursor: 'pointer',
        }}
        className="hover:bg-blue-50"
        onClick={() => onSelect?.(field)}
      >
        {field.value ? (
          field.type === 'signature' ? (
            <img src={field.value} alt="Signature" className="max-w-full max-h-full object-contain" />
          ) : (
            <span className="text-sm">{field.value}</span>
          )
        ) : (
          <span className="text-gray-400 text-sm">Click to fill</span>
        )}
      </div>
    );
  }

  // Edit mode - draggable and resizable with enableUserSelectFork
  return (
    <Rnd
      size={{ width: field.width, height: field.height }}
      position={{ x: field.x, y: field.y }}
      onDragStop={(e, d) => {
        onUpdate?.({
          ...field,
          x: d.x,
          y: d.y,
        });
      }}
      onResizeStop={(e, direction, ref, delta, position) => {
        onUpdate?.({
          ...field,
          width: parseInt(ref.style.width),
          height: parseInt(ref.style.height),
          ...position,
        });
      }}
      onClick={() => onSelect?.(field)}
      style={getFieldStyle()}
      enableUserSelectFork={false}
      dragHandleClassName="drag-handle"
      minWidth={field.type === 'checkbox' ? 20 : 60}
      minHeight={field.type === 'checkbox' ? 20 : 30}
    >
      <div className="drag-handle w-full h-full flex items-center justify-center">
        <span className="select-none pointer-events-none flex items-center gap-1">
          <span>{display.icon}</span>
          {field.type !== 'checkbox' && <span>{display.text}</span>}
        </span>
      </div>
    </Rnd>
  );
}
