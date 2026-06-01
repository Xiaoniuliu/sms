import { useEffect, useMemo, useState } from "react";

import {
  SmsActionDrawer,
  SmsButton,
  SmsDataTable,
  SmsDetailSection,
  SmsFieldGrid,
  SmsFormField,
  SmsFormSection,
  SmsPageHeader,
  SmsSelect,
  SmsStatusTag,
  SmsTableToolbar,
  SmsTextArea,
  type SmsStatusTone,
  type SmsTableColumn,
} from "@/components/sms";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import { getRiskLevelLabel, getRiskStatusLabel } from "@/lib/risk-display";
import { smsApi } from "@/lib/sms-api";
import type { CurrentUser, RiskDetail, RiskReviewPayload, RiskReviewSummary, RiskSummary } from "@/lib/sms-types";

interface RiskReviewsPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

function formatDateTime(value?: string | null) {
  if (!value) {
    return "-";
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : dateTimeFormatter.format(parsed);
}

function riskStatusTone(status: string): SmsStatusTone {
  switch ((status || "").toUpperCase()) {
    case "REASSESSING":
    case "VERIFY_PENDING":
      return "warning";
    case "ARCHIVED":
      return "success";
    case "VOIDED":
      return "danger";
    default:
      return "default";
  }
}

function riskLevelTone(level: string): SmsStatusTone {
  switch ((level || "").toUpperCase()) {
    case "HIGH":
      return "danger";
    case "MEDIUM":
      return "warning";
    case "LOW":
      return "success";
    default:
      return "default";
  }
}

function DetailItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="text-sm text-slate-900">{String(value || "-")}</div>
    </div>
  );
}

const emptyReviewForm: RiskReviewPayload = {
  residualSeverityScore: 2,
  residualLikelihoodScore: 2,
  reviewConclusion: "",
  archiveRecommended: false,
};

type RiskTableRow = RiskSummary & { id?: string | number };
type ReviewTableRow = RiskReviewSummary & { id?: string | number };

export function RiskReviewsPage({ currentUserError, permissions }: RiskReviewsPageProps) {
  const [risks, setRisks] = useState<RiskSummary[]>([]);
  const [reviews, setReviews] = useState<RiskReviewSummary[]>([]);
  const [selectedRiskNo, setSelectedRiskNo] = useState("");
  const [selectedRisk, setSelectedRisk] = useState<RiskDetail | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reviewForm, setReviewForm] = useState<RiskReviewPayload>(emptyReviewForm);
  const [archiveComment, setArchiveComment] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [riskData, reviewData] = await Promise.all([smsApi.listRisks(), smsApi.listRiskReviews()]);
      setRisks(riskData);
      setReviews(reviewData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "风险复评加载失败");
      setRisks([]);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadRiskDetail(riskNo: string) {
    if (!riskNo) {
      setSelectedRisk(null);
      return;
    }
    setDetailLoading(true);
    setError("");
    try {
      setSelectedRisk(await smsApi.getRiskDetail(riskNo));
    } catch (detailError) {
      setSelectedRisk(null);
      setError(detailError instanceof Error ? detailError.message : "风险复评详情加载失败");
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const reviewableRisks = useMemo(() => risks.filter((risk) => risk.riskStatus === "REASSESSING"), [risks]);
  const selectedRiskReviews = useMemo(() => reviews.filter((review) => review.riskNo === selectedRiskNo), [reviews, selectedRiskNo]);
  const latestReview = selectedRiskReviews[0] ?? null;
  const canCreateReview = permissions.has(SMS_PERMISSIONS.riskReviewCreate) && selectedRisk?.riskStatus === "REASSESSING";
  const canArchiveRisk = permissions.has(SMS_PERMISSIONS.riskReviewArchive) && selectedRisk?.riskStatus === "REASSESSING";
  const summaryItems = [
    { label: "复评记录", value: reviews.length },
    { label: "待复评风险", value: reviewableRisks.length },
    { label: "建议归档", value: reviews.filter((item) => item.archiveRecommended && item.residualRiskLevel !== "HIGH").length },
  ];

  function openRiskDrawer(riskNo: string) {
    setSelectedRiskNo(riskNo);
    setDrawerOpen(true);
    setReviewForm(emptyReviewForm);
    setArchiveComment("");
    void loadRiskDetail(riskNo);
  }

  async function handleCreateReview() {
    if (!selectedRisk) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const created = await smsApi.createRiskReview(selectedRisk.riskNo, reviewForm);
      setSuccess(`风险 ${created.riskNo} 已提交复评`);
      setReviewForm(emptyReviewForm);
      await loadData();
      await loadRiskDetail(created.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "风险复评提交失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveRisk() {
    if (!selectedRisk) {
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const archived = await smsApi.archiveRisk(selectedRisk.riskNo, { comment: archiveComment });
      setSuccess(`风险 ${archived.riskNo} 已归档`);
      setArchiveComment("");
      await loadData();
      await loadRiskDetail(archived.riskNo);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "风险归档失败");
    } finally {
      setSaving(false);
    }
  }

  const riskColumns: SmsTableColumn<RiskTableRow>[] = [
    {
      key: "riskTitle",
      title: "风险",
      width: 300,
      render: (risk) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-950">{risk.riskTitle}</div>
          <div className="text-xs text-slate-500">{risk.riskNo}</div>
        </div>
      ),
    },
    {
      key: "source",
      title: "来源",
      width: 260,
      render: (risk) => <span className="text-sm text-slate-600">{risk.sourceTitle || risk.sourceNo || "手工创建"}</span>,
    },
    {
      key: "status",
      title: "状态",
      width: 120,
      render: (risk) => <SmsStatusTag label={getRiskStatusLabel(risk.riskStatus)} tone={riskStatusTone(risk.riskStatus)} />,
    },
    {
      key: "level",
      title: "当前等级",
      width: 120,
      render: (risk) => <SmsStatusTag label={getRiskLevelLabel(risk.riskLevel)} tone={riskLevelTone(risk.riskLevel)} />,
    },
    {
      key: "createdAt",
      title: "创建时间",
      width: 180,
      render: (risk) => <span className="text-sm text-slate-600">{formatDateTime(risk.createdAt)}</span>,
    },
  ];

  const reviewColumns: SmsTableColumn<ReviewTableRow>[] = [
    {
      key: "reviewNo",
      title: "复评记录",
      width: 260,
      render: (review) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-950">{review.reviewNo}</div>
          <div className="text-xs text-slate-500">{review.riskNo}</div>
        </div>
      ),
    },
    {
      key: "riskTitle",
      title: "风险标题",
      width: 280,
      render: (review) => <span className="text-sm text-slate-600">{review.riskTitle}</span>,
    },
    {
      key: "residualRiskLevel",
      title: "残余等级",
      width: 120,
      render: (review) => <SmsStatusTag label={getRiskLevelLabel(review.residualRiskLevel)} tone={riskLevelTone(review.residualRiskLevel)} />,
    },
    {
      key: "scores",
      title: "残余评分",
      width: 140,
      render: (review) => (
        <span className="text-sm text-slate-600">
          严重度 {review.residualSeverityScore} / 可能性 {review.residualLikelihoodScore}
        </span>
      ),
    },
    {
      key: "archiveRecommended",
      title: "归档建议",
      width: 120,
      render: (review) => <SmsStatusTag label={review.archiveRecommended ? "建议归档" : "暂不归档"} tone={review.archiveRecommended ? "success" : "default"} />,
    },
    {
      key: "createdAt",
      title: "创建时间",
      width: 180,
      render: (review) => <span className="text-sm text-slate-600">{formatDateTime(review.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      <SmsPageHeader title="风险复评" description="在控制措施验证完成后发起风险复评，确认残余风险，并决定是否归档。" />

      <section className="grid border-y border-slate-200 bg-white md:grid-cols-3">
        {summaryItems.map((item) => (
          <div key={item.label} className="border-b border-slate-200 px-5 py-4 md:border-b-0 md:border-r last:md:border-r-0">
            <div className="text-xs font-medium text-slate-500">{item.label}</div>
            <div className="mt-1 text-2xl font-semibold text-slate-950">{item.value}</div>
          </div>
        ))}
      </section>

      {currentUserError ? <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{currentUserError}</div> : null}
      {error ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
      {success ? <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div> : null}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <SmsTableToolbar
          meta={`共 ${reviewableRisks.length} 条待复评风险`}
          secondaryActions={[{ key: "refresh", label: "刷新", loading, disabled: saving, onClick: () => void loadData() }]}
        />
        <SmsDataTable<RiskTableRow>
          rowKey={(risk) => risk.riskNo}
          columns={riskColumns}
          data={reviewableRisks}
          loading={loading}
          emptyText="当前没有处于复评阶段的风险。"
          selectedKey={selectedRiskNo}
          onRowSelect={(risk) => openRiskDrawer(risk.riskNo)}
        />
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <SmsTableToolbar meta={`共 ${reviews.length} 条复评记录`} />
        <SmsDataTable<ReviewTableRow>
          rowKey={(review) => review.reviewNo}
          columns={reviewColumns}
          data={reviews}
          loading={loading}
          emptyText="当前没有复评记录。"
          selectedKey={latestReview?.reviewNo}
          onRowSelect={(review) => openRiskDrawer(review.riskNo)}
        />
      </section>

      <SmsActionDrawer
        open={drawerOpen}
        title={selectedRisk?.riskTitle ?? "风险复评详情"}
        description={selectedRiskNo}
        width={720}
        submitting={saving || detailLoading}
        onClose={() => setDrawerOpen(false)}
      >
        {detailLoading ? <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-8 text-sm text-slate-500">正在加载复评详情</div> : null}
        {!detailLoading && selectedRisk ? (
          <>
            <SmsDetailSection title="风险信息">
              <SmsFieldGrid className="sm:grid-cols-3">
                <DetailItem label="风险编号" value={selectedRisk.riskNo} />
                <DetailItem label="当前状态" value={getRiskStatusLabel(selectedRisk.riskStatus)} />
                <DetailItem label="当前等级" value={getRiskLevelLabel(selectedRisk.riskLevel)} />
                <DetailItem label="已下发措施" value={selectedRisk.actions.length} />
                <DetailItem label="最近复评" value={latestReview ? `${latestReview.reviewNo} / ${getRiskLevelLabel(latestReview.residualRiskLevel)}` : "暂无"} />
                <DetailItem label="来源" value={selectedRisk.sourceTitle || selectedRisk.sourceNo || "手工创建"} />
              </SmsFieldGrid>
              <p className="mt-4 text-sm leading-6 text-slate-700">{selectedRisk.description || "暂无风险描述"}</p>
            </SmsDetailSection>

            <SmsDetailSection title="复评历史">
              {selectedRiskReviews.length === 0 ? (
                <div className="rounded-md border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">当前风险暂无复评记录。</div>
              ) : (
                <div className="space-y-3">
                  {selectedRiskReviews.map((review) => (
                    <div key={review.reviewNo} className="rounded-md border border-slate-200 px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-950">{review.reviewNo}</span>
                        <SmsStatusTag label={getRiskLevelLabel(review.residualRiskLevel)} tone={riskLevelTone(review.residualRiskLevel)} />
                        <SmsStatusTag label={review.archiveRecommended ? "建议归档" : "暂不归档"} tone={review.archiveRecommended ? "success" : "default"} />
                      </div>
                      <p className="mt-2 text-sm text-slate-600">残余严重度 {review.residualSeverityScore} / 残余可能性 {review.residualLikelihoodScore}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{review.reviewConclusion || "暂无复评结论"}</p>
                    </div>
                  ))}
                </div>
              )}
            </SmsDetailSection>

            <SmsFormSection title="提交风险复评" description="仅当风险处于复评中且当前账号具备复评权限时可提交。">
              <SmsFieldGrid>
                <SmsSelect
                  label="残余严重度"
                  value={String(reviewForm.residualSeverityScore)}
                  testId="risk-review-severity"
                  options={[1, 2, 3, 4, 5].map((value) => ({ label: String(value), value: String(value) }))}
                  onChange={(value) => setReviewForm((current) => ({ ...current, residualSeverityScore: Number(value) }))}
                />
                <SmsSelect
                  label="残余可能性"
                  value={String(reviewForm.residualLikelihoodScore)}
                  testId="risk-review-likelihood"
                  options={[1, 2, 3, 4, 5].map((value) => ({ label: String(value), value: String(value) }))}
                  onChange={(value) => setReviewForm((current) => ({ ...current, residualLikelihoodScore: Number(value) }))}
                />
              </SmsFieldGrid>
              <SmsTextArea label="复评结论" value={reviewForm.reviewConclusion || ""} minRows={4} testId="risk-review-conclusion" onChange={(value) => setReviewForm((current) => ({ ...current, reviewConclusion: value }))} />
              <SmsFormField label="归档建议">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    data-testid="risk-review-archive-recommended"
                    type="checkbox"
                    checked={reviewForm.archiveRecommended}
                    onChange={(event) => setReviewForm((current) => ({ ...current, archiveRecommended: event.target.checked }))}
                  />
                  本次复评建议归档
                </label>
              </SmsFormField>
              <SmsButton data-testid="risk-review-submit" type="primary" disabled={!canCreateReview || saving} loading={saving} onClick={() => void handleCreateReview()}>
                提交复评
              </SmsButton>
            </SmsFormSection>

            <SmsFormSection title="归档风险" description="归档基于当前风险状态和复评结论执行，不额外增加业务动作。">
              <SmsTextArea label="归档说明" value={archiveComment} minRows={3} testId="risk-archive-comment" onChange={setArchiveComment} />
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                {latestReview
                  ? `最近一次复评：${latestReview.reviewNo}，残余等级 ${getRiskLevelLabel(latestReview.residualRiskLevel)}，${latestReview.archiveRecommended ? "建议归档" : "暂不建议归档"}。`
                  : "暂无复评记录，暂不能归档。"}
              </div>
              <SmsButton data-testid="risk-archive-submit" type="primary" disabled={!canArchiveRisk || saving} loading={saving} onClick={() => void handleArchiveRisk()}>
                执行归档
              </SmsButton>
            </SmsFormSection>
          </>
        ) : null}
      </SmsActionDrawer>
    </div>
  );
}
