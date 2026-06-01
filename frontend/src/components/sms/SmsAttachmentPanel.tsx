import { type ChangeEvent } from "react";
import { Download, LoaderCircle, Paperclip, RefreshCcw, Trash2, Upload } from "lucide-react";

import { formatDateTime, getAttachmentStageLabel, getAttachmentStatusLabel } from "@/lib/sms-display";
import type { AttachmentFileSummary } from "@/lib/sms-types";

export type SmsAttachmentPanelMode = "actionDraft" | "readonlyFlow" | "readonlyStage";

export type SmsAttachmentViewItem = {
  key: string;
  fileName: string;
  sourceLabel: string;
  stageLabel: string;
  statusLabel: string;
  uploadedByLabel: string;
  uploadedAtLabel: string;
  sizeLabel: string;
  raw: AttachmentFileSummary;
};

type SmsAttachmentPanelProps = {
  mode: SmsAttachmentPanelMode;
  scope: string;
  title: string;
  description?: string;
  items: SmsAttachmentViewItem[];
  loading?: boolean;
  error?: string;
  emptyText?: string;
  refreshing?: boolean;
  uploading?: boolean;
  downloadingKey?: string;
  discardingKey?: string;
  uploadLabel?: string;
  onRefresh?: () => void;
  onUploadFile?: (file: File) => void;
  onDownload?: (item: SmsAttachmentViewItem) => void;
  onDiscard?: (item: SmsAttachmentViewItem) => void;
  onPick?: (item: SmsAttachmentViewItem) => void;
  pickLabel?: string;
};

function formatFileSize(size?: number) {
  const value = Number(size ?? 0);
  if (value < 1024) {
    return `${value} B`;
  }
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function toSmsAttachmentViewItem(
  item: AttachmentFileSummary,
  options: {
    sourceLabel?: string;
    uploadedByLabel?: string;
    keyPrefix?: string;
  } = {},
): SmsAttachmentViewItem {
  const fileName = item.fileName || "未命名附件";
  const stageLabel = getAttachmentStageLabel(item.stage);

  return {
    key: `${options.keyPrefix ?? "attachment"}-${item.attachmentNo || item.fileKey || fileName}`,
    fileName,
    sourceLabel: options.sourceLabel || stageLabel,
    stageLabel,
    statusLabel: getAttachmentStatusLabel(item.status),
    uploadedByLabel: options.uploadedByLabel || item.uploadedByName || "-",
    uploadedAtLabel: item.uploadedAt ? formatDateTime(item.uploadedAt) : "-",
    sizeLabel: formatFileSize(item.size),
    raw: item,
  };
}

export function SmsAttachmentPanel({
  mode,
  scope,
  title,
  description,
  items,
  loading = false,
  error = "",
  emptyText,
  refreshing = false,
  uploading = false,
  downloadingKey = "",
  discardingKey = "",
  uploadLabel = "上传附件",
  onRefresh,
  onUploadFile,
  onDownload,
  onDiscard,
  onPick,
  pickLabel = "选用此文件",
}: SmsAttachmentPanelProps) {
  const canUpload = mode === "actionDraft" && Boolean(onUploadFile);
  const resolvedEmptyText =
    emptyText ?? (mode === "actionDraft" ? "当前还没有待提交附件。" : mode === "readonlyStage" ? "暂无该阶段已提交附件。" : "暂无已提交附件。");

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      onUploadFile?.(file);
    }
  }

  return (
    <section
      className="border border-slate-200 bg-white"
      data-testid="sms-attachment-panel"
      data-attachment-mode={mode}
      data-attachment-scope={scope}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-950">{title}</h3>
          {description ? <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p> : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCcw className={`size-4 ${loading || refreshing ? "animate-spin" : ""}`} />
              刷新
            </button>
          ) : null}
          {canUpload ? (
            <label className="inline-flex cursor-pointer items-center gap-2 bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 aria-disabled:cursor-not-allowed aria-disabled:opacity-60">
              <Upload className="size-4" />
              {uploading ? "上传中..." : uploadLabel}
              <input type="file" className="hidden" onChange={handleFileChange} disabled={uploading} />
            </label>
          ) : null}
        </div>
      </div>

      {error ? <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div> : null}

      {loading ? (
        <div className="flex items-center gap-2 px-4 py-8 text-sm text-slate-500">
          <LoaderCircle className="size-4 animate-spin" />
          正在加载附件
        </div>
      ) : items.length === 0 ? (
        <div className="px-4 py-8 text-sm text-slate-500">{resolvedEmptyText}</div>
      ) : (
        <div className="divide-y divide-slate-200">
          {items.map((item) => {
            const rawKey = item.raw.fileKey || item.key;
            const canDiscard = mode === "actionDraft" && item.raw.status === "DRAFT" && Boolean(item.raw.attachmentNo) && Boolean(onDiscard);

            return (
              <div
                key={item.key}
                className="grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,1.35fr)_minmax(130px,0.7fr)_minmax(170px,0.9fr)_minmax(145px,0.75fr)_auto] md:items-center"
                data-testid="sms-attachment-row"
                data-file-name={item.fileName}
                data-stage-label={item.stageLabel}
                data-status-label={item.statusLabel}
              >
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-2 text-slate-950">
                    <Paperclip className="size-4 shrink-0 text-slate-500" />
                    <span className="truncate text-sm font-medium">{item.fileName}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{item.sizeLabel}</p>
                </div>
                <div className="text-sm text-slate-600">
                  <p>{item.sourceLabel}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.stageLabel}</p>
                </div>
                <div className="text-sm text-slate-600">
                  <p>{item.statusLabel}</p>
                  <p className="mt-1 truncate text-xs text-slate-500">上传人：{item.uploadedByLabel}</p>
                </div>
                <div className="text-sm text-slate-600">{item.uploadedAtLabel}</div>
                <div className="flex flex-wrap justify-start gap-2 md:justify-end">
                  {onPick ? (
                    <button
                      type="button"
                      onClick={() => onPick(item)}
                      className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {pickLabel}
                    </button>
                  ) : null}
                  {canDiscard ? (
                    <button
                      type="button"
                      onClick={() => onDiscard?.(item)}
                      disabled={discardingKey === item.raw.attachmentNo}
                      className="inline-flex items-center gap-2 border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-60"
                    >
                      <Trash2 className="size-4" />
                      {discardingKey === item.raw.attachmentNo ? "撤回中" : "撤回"}
                    </button>
                  ) : null}
                  {onDownload ? (
                    <button
                      type="button"
                      onClick={() => onDownload(item)}
                      disabled={downloadingKey === rawKey}
                      className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <Download className="size-4" />
                      {downloadingKey === rawKey ? "下载中" : "下载"}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
