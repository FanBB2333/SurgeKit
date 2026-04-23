interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = "确定",
  cancelText = "取消",
  danger,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        className="w-[360px] card shadow-pop p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-base font-semibold mb-1.5">{title}</div>
        <div className="text-sm text-ink-600 dark:text-ink-300 mb-4">{message}</div>
        <div className="flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            className={danger ? "btn bg-red-500 text-white border-transparent hover:bg-red-600" : "btn btn-primary"}
            onClick={onConfirm}
            autoFocus
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
