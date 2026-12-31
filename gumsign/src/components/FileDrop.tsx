import { CloudUpload, X } from 'lucide-react';
import {
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react';
import { formatBytes } from '../lib/format';

interface FileDropProps {
  id: string;
  accept: string;
  file: File | null;
  onFile: (file: File | null) => void;
  label: string;
  hint: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export default function FileDrop({
  id,
  accept,
  file,
  onFile,
  label,
  hint,
  icon,
  disabled = false,
}: FileDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onFile(dropped);
  }

  return (
    <div
      className={`file-drop${dragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}${disabled ? ' is-disabled' : ''}`}
      onDragEnter={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        id={id}
        className="sr-only"
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={(event) => {
          const selected = event.target.files?.[0] ?? null;
          if (selected) onFile(selected);
          event.target.value = '';
        }}
      />

      {file ? (
        <div className="file-selected">
          <span className="file-selected-icon" aria-hidden="true">
            {icon ?? <CloudUpload size={20} />}
          </span>
          <div className="file-selected-copy">
            <strong title={file.name}>{file.name}</strong>
            <span>
              {formatBytes(file.size)} <span className="dot-sep">·</span> File ready
            </span>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={() => onFile(null)}
            aria-label={`Remove ${file.name}`}
            disabled={disabled}
          >
            <X size={17} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="file-drop-button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          <span className="file-drop-icon" aria-hidden="true">
            {icon ?? <CloudUpload size={22} />}
          </span>
          <span className="file-drop-copy">
            <strong>{label}</strong>
            <span>{hint}</span>
          </span>
          <span className="file-drop-browse">Browse</span>
        </button>
      )}
    </div>
  );
}
