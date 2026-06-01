import { useEffect, useMemo, useRef, useState } from "react";
import { SmsAttachmentPanel, toSmsAttachmentViewItem, type SmsAttachmentPanelMode, type SmsAttachmentViewItem } from "@/components/sms";
import { smsApi } from "@/lib/sms-api";
import { getAttachmentStageLabel } from "@/lib/sms-display";
import type { AttachmentFileSummary } from "@/lib/sms-types";

interface AttachmentCenterProps {
  businessType: string;
  businessNo: string;
  stage?: string;
  title?: string;
  description?: string;
  onPickFileKey?: (fileKey: string) => void;
  draftOnly?: boolean;
  onDraftChange?: (attachments: AttachmentFileSummary[]) => void;
  allowUpload?: boolean;
  showDrafts?: boolean;
}

function getLoadKey(businessType: string, businessNo: string, stage: string | undefined, draftOnly: boolean) {
  return [businessType, businessNo, stage ?? "", String(draftOnly)].join("|");
}

function matchesStage(item: AttachmentFileSummary, businessType: string, stage?: string) {
  if (!stage) {
    return true;
  }
  if (item.stage === stage) {
    return true;
  }
  return businessType === "report-draft" && stage === "REPORT_SUBMIT" && !item.stage;
}

export function AttachmentCenter({
  businessType,
  businessNo,
  stage,
  title = "附件中心",
  description = "支持上传、查看和下载当前业务单据附件。",
  onPickFileKey,
  draftOnly = false,
  onDraftChange,
  allowUpload = true,
  showDrafts = true,
}: AttachmentCenterProps) {
  const currentLoadKey = getLoadKey(businessType, businessNo, stage, draftOnly);
  const activeLoadKeyRef = useRef(currentLoadKey);
  const loadRequestSeq = useRef(0);
  activeLoadKeyRef.current = currentLoadKey;
  const [items, setItems] = useState<AttachmentFileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState("");
  const [discardingNo, setDiscardingNo] = useState("");

  async function loadAttachments() {
    const loadKey = getLoadKey(businessType, businessNo, stage, draftOnly);
    if (loadKey !== activeLoadKeyRef.current) {
      return;
    }
    const requestId = ++loadRequestSeq.current;

    if (!businessNo) {
      setItems([]);
      onDraftChange?.([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await smsApi.listAttachments(businessType, businessNo);
      if (requestId !== loadRequestSeq.current || loadKey !== activeLoadKeyRef.current) {
        return;
      }
      const stageItems = data.filter((item) => matchesStage(item, businessType, stage));
      const draftItems = stageItems.filter((item) => item.status === "DRAFT" && item.attachmentNo);
      setItems(draftOnly ? draftItems : showDrafts ? stageItems : stageItems.filter((item) => item.status !== "DRAFT"));
      onDraftChange?.(draftItems);
      setError("");
    } catch (loadError) {
      if (requestId !== loadRequestSeq.current || loadKey !== activeLoadKeyRef.current) {
        return;
      }
      setItems([]);
      onDraftChange?.([]);
      setError(loadError instanceof Error ? loadError.message : "附件加载失败");
    } finally {
      if (requestId === loadRequestSeq.current && loadKey === activeLoadKeyRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    activeLoadKeyRef.current = currentLoadKey;
    void loadAttachments();
    return () => {
      loadRequestSeq.current += 1;
    };
  }, [businessType, businessNo, stage, draftOnly, showDrafts, currentLoadKey]);

  async function handleUploadFile(file: File) {
    if (!file || !businessNo) {
      return;
    }

    setUploading(true);
    try {
      await smsApi.uploadAttachment({ businessType, businessNo, stage, file });
      setError("");
      await loadAttachments();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "附件上传失败");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload(item: SmsAttachmentViewItem) {
    setDownloadingKey(item.raw.fileKey);
    try {
      const downloaded = await smsApi.downloadAttachment(item.raw.fileKey);
      const url = URL.createObjectURL(downloaded.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = downloaded.fileName || item.raw.fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError("");
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "附件下载失败");
    } finally {
      setDownloadingKey("");
    }
  }

  async function handleDiscard(item: SmsAttachmentViewItem) {
    if (!item.raw.attachmentNo) {
      return;
    }

    setDiscardingNo(item.raw.attachmentNo);
    try {
      await smsApi.discardAttachment(item.raw.attachmentNo);
      setError("");
      await loadAttachments();
    } catch (discardError) {
      setError(discardError instanceof Error ? discardError.message : "附件撤回失败");
    } finally {
      setDiscardingNo("");
    }
  }

  const panelMode: SmsAttachmentPanelMode = draftOnly || allowUpload ? "actionDraft" : "readonlyStage";
  const viewItems = useMemo(
    () =>
      items.map((item) =>
        toSmsAttachmentViewItem(item, {
          sourceLabel: getAttachmentStageLabel(item.stage),
          uploadedByLabel: item.uploadedByName || "-",
          keyPrefix: `${businessType}-${businessNo}-${stage ?? "all"}`,
        }),
      ),
    [businessNo, businessType, items, stage],
  );

  return (
    <SmsAttachmentPanel
      mode={panelMode}
      scope={`${businessType}-${businessNo}-${stage ?? "all"}`}
      title={title}
      description={description}
      items={viewItems}
      loading={loading}
      error={error}
      uploading={uploading}
      downloadingKey={downloadingKey}
      discardingKey={discardingNo}
      onRefresh={() => void loadAttachments()}
      onUploadFile={allowUpload ? (file) => void handleUploadFile(file) : undefined}
      onDownload={(item) => void handleDownload(item)}
      onDiscard={(item) => void handleDiscard(item)}
      onPick={onPickFileKey ? (item) => onPickFileKey(item.raw.fileKey) : undefined}
    />
  );
}
