import { Modal } from "@douyinfe/semi-ui";

type SmsConfirmModalProps = {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function SmsConfirmModal({
  open,
  title,
  message,
  confirmText = "确认",
  cancelText = "取消",
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: SmsConfirmModalProps) {
  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  return (
    <Modal
      visible={open}
      title={title}
      okText={confirmText}
      cancelText={cancelText}
      okButtonProps={{ type: danger ? "danger" : "primary", loading }}
      cancelButtonProps={{ disabled: loading }}
      maskClosable={!loading}
      closable={!loading}
      width="min(520px, calc(100vw - 32px))"
      onOk={onConfirm}
      onCancel={handleCancel}
    >
      <p className="break-words text-sm leading-6 text-slate-600">{message}</p>
    </Modal>
  );
}
