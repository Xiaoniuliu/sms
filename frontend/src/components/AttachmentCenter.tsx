import { type ChangeEvent, useEffect, useState } from "react";
import { Download, LoaderCircle, Paperclip, RefreshCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { smsApi } from "@/lib/sms-api";
import type { AttachmentFileSummary } from "@/lib/sms-types";

interface AttachmentCenterProps {
  businessType: string;
  businessNo: string;
  title?: string;
  description?: string;
  onPickFileKey?: (fileKey: string) => void;
  allowUpload?: boolean;
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentCenter({
  businessType,
  businessNo,
  title = "附件中心",
  description = "支持上传、查看和下载当前业务单据附件。",
  onPickFileKey,
  allowUpload = true,
}: AttachmentCenterProps) {
  const [items, setItems] = useState<AttachmentFileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function loadAttachments() {
    if (!businessNo) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await smsApi.listAttachments(businessType, businessNo);
      setItems(data);
      setError("");
    } catch (loadError) {
      setItems([]);
      setError(loadError instanceof Error ? loadError.message : "附件加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAttachments();
  }, [businessType, businessNo]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !businessNo) {
      return;
    }

    setUploading(true);
    try {
      await smsApi.uploadAttachment({ businessType, businessNo, file });
      setError("");
      await loadAttachments();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "附件上传失败");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="space-y-4 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-[0_10px_24px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium text-slate-900">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="rounded-2xl" onClick={() => void loadAttachments()} disabled={loading}>
            <RefreshCcw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            刷新
          </Button>
          {allowUpload ? (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
              <Upload className="size-4" />
              {uploading ? "上传中..." : "上传附件"}
              <input type="file" className="hidden" onChange={(event) => void handleUpload(event)} disabled={uploading} />
            </label>
          ) : null}
        </div>
      </div>

      {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div> : null}

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-8 text-sm text-slate-500">
          <LoaderCircle className="size-4 animate-spin" />
          正在加载附件
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-sm text-slate-500">当前还没有附件。</div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.fileKey} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Paperclip className="size-4 shrink-0" />
                    <p className="truncate text-sm font-medium">{item.fileName}</p>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {formatFileSize(item.size)} / {item.uploadedAt}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-400">{item.fileKey}</p>
                </div>
                <div className="flex gap-2">
                  {onPickFileKey ? (
                    <Button type="button" variant="outline" className="rounded-2xl" onClick={() => onPickFileKey(item.fileKey)}>
                      选用此文件
                    </Button>
                  ) : null}
                  <a
                    href={item.downloadUrl}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="size-4" />
                    下载
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
