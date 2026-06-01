import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { Button, Checkbox, Input, Radio, TextArea } from "@douyinfe/semi-ui";
import { AttachmentCenter } from "@/components/AttachmentCenter";
import { WorkNotice, WorkRail, WorkSection, WorkSectionIntro } from "@/components/sms/work-surface";
import { SmsConfirmModal, SmsFormSection } from "@/components/sms";
import { DateTimeConfirmField } from "@/components/ui/datetime-confirm-field";
import {
  createEmptyMandatoryForm,
  icingOptions,
  investigationStatusOptions,
  mandatoryAerodromeOptions,
  mandatoryAtcOptions,
  mandatoryFlightOpsOptions,
  mandatoryFlightPhaseOptions,
  mandatoryNatureOfFlightOptions,
  precipitationIntensityOptions,
  precipitationTypeOptions,
  reportKindOptions,
  runwaySurfaceOptions,
  turbulenceOptions,
  yesNoOptions,
} from "@/lib/report-submission";
import { smsApi } from "@/lib/sms-api";
import { SMS_PERMISSIONS, type SmsPermission } from "@/lib/sms-access";
import type { AttachmentFileSummary, CreateReportPayload, CurrentUser, MandatoryReportForm } from "@/lib/sms-types";

type ReportVariant = "VOLUNTARY" | "MANDATORY" | "ANONYMOUS";

interface ReportSubmissionPageProps {
  variant: ReportVariant;
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
  publicMode?: boolean;
}

interface BasicReportForm {
  title: string;
  description: string;
  occurrenceTime: string;
  occurrenceLocation: string;
  flightNo: string;
  aircraftNo: string;
  cargoType: string;
  dangerousGoodsClass: string;
}

type ErrorMap = Record<string, string>;
type NativeTextChange = { target: { value: string } };

const REPORT_TYPE_LABELS: Record<ReportVariant, string> = {
  VOLUNTARY: "自愿",
  MANDATORY: "强制",
  ANONYMOUS: "匿名",
};

const SUBMIT_PERMISSIONS: Record<ReportVariant, SmsPermission> = {
  VOLUNTARY: SMS_PERMISSIONS.reportVoluntarySubmit,
  MANDATORY: SMS_PERMISSIONS.reportMandatorySubmit,
  ANONYMOUS: SMS_PERMISSIONS.reportAnonymousSubmit,
};

function createEmptyBasicForm(): BasicReportForm {
  return {
    title: "",
    description: "",
    occurrenceTime: "",
    occurrenceLocation: "",
    flightNo: "",
    aircraftNo: "",
    cargoType: "",
    dangerousGoodsClass: "",
  };
}

function createDraftAttachmentNo(userId?: string | number | null) {
  const ownerPrefix = userId ? `u${userId}-` : "";
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${ownerPrefix}draft-${crypto.randomUUID()}`;
  }
  return `${ownerPrefix}draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toggleArrayValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function buildMandatoryDescription(form: MandatoryReportForm) {
  return form.occurrenceDescription.trim();
}

function buildMandatoryOccurrenceLocation(form: MandatoryReportForm) {
  if (form.position.trim()) {
    return form.position.trim();
  }
  return [form.fromAirport.trim(), form.toAirport.trim()].filter(Boolean).join(" -> ");
}

function getPageMeta(variant: ReportVariant) {
  switch (variant) {
    case "VOLUNTARY":
      return {
        title: "自愿报告",
        description: "用于主动上报隐患、建议和一般不安全情况，表单保持轻量，优先降低填写门槛。",
        banner: "轻量填报，聚焦问题本身和发生场景。",
        submitText: "提交自愿报告",
      };
    case "ANONYMOUS":
      return {
        title: "匿名报告",
        description: "匿名报告不展示个人身份信息，仅保留必要系统审计信息，用于保护报告人身份。",
        banner: "匿名提交模式已开启，页面不会采集姓名、工号、电话等身份字段。",
        submitText: "提交匿名报告",
      };
    default:
      return {
        title: "强制报告",
        description: "基于 AACM Occurrence Report Page 1 的固定模板，按分组单页方式采集事件信息。",
        banner: "强制报告固定模板：一期仅实现 Page 1，采用核心必填和结构化扩展字段存储。",
        submitText: "提交强制报告",
      };
  }
}

function getSharedFieldPlaceholders(variant: ReportVariant) {
  return {
    flightNo: "如 CK2021",
    aircraftNo: "如 B-2208",
    cargoType: variant === "MANDATORY" ? "如 General Cargo / DG" : "如普货、危险品、特种货物",
    dangerousGoodsClass: variant === "MANDATORY" ? "如 CLASS 9" : "如第9类危险品",
  };
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p className="text-sm text-destructive">{message}</p>;
}

function FormTextInput({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: string;
  onChange?: (event: NativeTextChange) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return <Input value={value} placeholder={placeholder} disabled={disabled} style={{ width: "100%" }} onChange={(nextValue) => onChange?.({ target: { value: nextValue } })} />;
}

function FormTextArea({
  value,
  onChange,
  placeholder,
  disabled,
}: {
  value: string;
  onChange?: (event: NativeTextChange) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <TextArea
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      autosize={{ minRows: 4, maxRows: 8 }}
      onChange={(nextValue) => onChange?.({ target: { value: nextValue } })}
    />
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <SmsFormSection title={title} description={description} className="bg-white px-5">
      <div>{children}</div>
    </SmsFormSection>
  );
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-2 text-sm text-slate-800">{value || "-"}</p>
    </div>
  );
}

export function ReportSubmissionPage({ variant, currentUser, currentUserError, permissions, publicMode = false }: ReportSubmissionPageProps) {
  const meta = useMemo(() => getPageMeta(variant), [variant]);
  const placeholders = useMemo(() => getSharedFieldPlaceholders(variant), [variant]);
  const canSubmit = publicMode || permissions.has(SUBMIT_PERMISSIONS[variant]);
  const [basicForm, setBasicForm] = useState<BasicReportForm>(createEmptyBasicForm);
  const [mandatoryForm, setMandatoryForm] = useState<MandatoryReportForm>(() => createEmptyMandatoryForm(currentUser));
  const [errors, setErrors] = useState<ErrorMap>({});
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState<{ reportNo: string; type: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [draftAttachmentNo, setDraftAttachmentNo] = useState(() => createDraftAttachmentNo(currentUser?.userId));
  const [draftAttachments, setDraftAttachments] = useState<AttachmentFileSummary[]>([]);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const submitInFlightRef = useRef(false);

  useEffect(() => {
    if (variant !== "MANDATORY") {
      return;
    }
    setMandatoryForm((prev) => ({
      ...prev,
      reporterName: prev.reporterName || currentUser?.displayName || "",
      employerName: prev.employerName || currentUser?.orgName || "",
      signature: prev.signature || currentUser?.displayName || "",
    }));
  }, [currentUser, variant]);

  useEffect(() => {
    setErrors({});
    setSubmitError("");
    setSubmitSuccess(null);
    setBasicForm(createEmptyBasicForm());
    setMandatoryForm(createEmptyMandatoryForm(currentUser));
    setDraftAttachmentNo(createDraftAttachmentNo(currentUser?.userId));
    setDraftAttachments([]);
    setConfirmSubmitOpen(false);
  }, [currentUser, variant]);

  function setBasicValue<K extends keyof BasicReportForm>(key: K, value: BasicReportForm[K]) {
    setBasicForm((prev) => ({ ...prev, [key]: value }));
  }

  function setMandatoryValue<K extends keyof MandatoryReportForm>(key: K, value: MandatoryReportForm[K]) {
    setMandatoryForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate() {
    const nextErrors: ErrorMap = {};

    if (!basicForm.title.trim()) {
      nextErrors.title = "请填写报告标题。";
    }

    if (variant === "MANDATORY") {
      if (!basicForm.occurrenceTime) nextErrors.occurrenceTime = "请填写事件时间。";
      if (!basicForm.flightNo.trim()) nextErrors.flightNo = "请填写航班号。";
      if (!mandatoryForm.aircraftTypeSeries.trim()) nextErrors.aircraftTypeSeries = "请填写机型及系列。";
      if (!mandatoryForm.registration.trim()) nextErrors.registration = "请填写注册号。";
      if (!mandatoryForm.operator.trim()) nextErrors.operator = "请填写运营人。";
      if (!mandatoryForm.dateOfOccurrence) nextErrors.dateOfOccurrence = "请填写事件日期。";
      if (!mandatoryForm.fromAirport.trim()) nextErrors.fromAirport = "请填写起点。";
      if (!mandatoryForm.toAirport.trim()) nextErrors.toAirport = "请填写终点。";
      if (mandatoryForm.flightPhases.length === 0) nextErrors.flightPhases = "请至少选择一个飞行阶段。";
      if (mandatoryForm.natureOfFlight.length === 0) nextErrors.natureOfFlight = "请至少选择一个飞行性质。";
      if (
        mandatoryForm.occurrenceType.atcRelated.length === 0 &&
        mandatoryForm.occurrenceType.aerodromeRelated.length === 0 &&
        mandatoryForm.occurrenceType.flightOpsRelated.length === 0
      ) {
        nextErrors.occurrenceType = "请至少选择一个事件类型。";
      }
      if (
        mandatoryForm.occurrenceType.otherText.trim().length === 0 &&
        mandatoryForm.occurrenceType.flightOpsRelated.includes("Other In-Flight Emergency")
      ) {
        nextErrors.occurrenceTypeOtherText = "选择 Other In-Flight Emergency 时必须填写补充说明。";
      }
      if (!mandatoryForm.occurrenceDescription.trim()) nextErrors.occurrenceDescription = "请填写事件描述。";
      if (!mandatoryForm.reportKind) nextErrors.reportKind = "请选择 Report 原件/副本。";
      if (!mandatoryForm.investigationStatus) nextErrors.investigationStatus = "请选择 Investigation 状态。";
      if (!mandatoryForm.reporterName.trim()) nextErrors.reporterName = "请填写姓名。";
      if (!mandatoryForm.reporterPosition.trim()) nextErrors.reporterPosition = "请填写职务。";
      if (!mandatoryForm.employerName.trim()) nextErrors.employerName = "请填写雇主名称。";
      if (!mandatoryForm.reportDate) nextErrors.reportDate = "请填写签署日期。";

      const hasMaintenanceData = [
        mandatoryForm.engineTypeSeries,
        mandatoryForm.componentPart,
        mandatoryForm.manufacturer,
        mandatoryForm.partNo,
        mandatoryForm.serialNo,
        mandatoryForm.manualRef,
        mandatoryForm.componentOhRepairOrg,
        mandatoryForm.maintenanceEngineeringDetails,
      ].some((value) => value.trim());

      if (hasMaintenanceData) {
        if (!mandatoryForm.componentPart.trim()) nextErrors.componentPart = "填写维修工程信息后，部件/组件为必填。";
        if (!mandatoryForm.manufacturer.trim()) nextErrors.manufacturer = "填写维修工程信息后，制造商为必填。";
        if (!mandatoryForm.partNo.trim()) nextErrors.partNo = "填写维修工程信息后，件号为必填。";
      }
    } else {
      if (!basicForm.description.trim()) nextErrors.description = "请填写问题描述。";
      if (!basicForm.occurrenceTime) nextErrors.occurrenceTime = "请填写发生时间。";
      if (!basicForm.occurrenceLocation.trim()) nextErrors.occurrenceLocation = "请填写发生地点。";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function buildSubmitPayload(): CreateReportPayload {
    return (
      variant === "MANDATORY"
        ? {
            type: "MANDATORY",
            title: basicForm.title.trim(),
            description: buildMandatoryDescription(mandatoryForm),
            occurrenceTime: new Date(basicForm.occurrenceTime).toISOString(),
            occurrenceLocation: buildMandatoryOccurrenceLocation(mandatoryForm),
            flightNo: basicForm.flightNo.trim(),
            aircraftNo: mandatoryForm.registration.trim(),
            cargoType: basicForm.cargoType.trim(),
            dangerousGoodsClass: basicForm.dangerousGoodsClass.trim(),
            channel: "WEB",
            mandatoryForm,
            attachmentDraftNo: draftAttachmentNo,
          }
        : {
            type: variant,
            title: basicForm.title.trim(),
            description: basicForm.description.trim(),
            occurrenceTime: new Date(basicForm.occurrenceTime).toISOString(),
            occurrenceLocation: basicForm.occurrenceLocation.trim(),
            flightNo: basicForm.flightNo.trim(),
            aircraftNo: basicForm.aircraftNo.trim(),
            cargoType: basicForm.cargoType.trim(),
            dangerousGoodsClass: basicForm.dangerousGoodsClass.trim(),
            channel: "WEB",
            attachmentDraftNo: variant === "ANONYMOUS" ? undefined : draftAttachmentNo,
          }
    );
  }

  async function submitReport() {
    if (submitInFlightRef.current) {
      return;
    }
    submitInFlightRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess(null);

    try {
      const result = await smsApi.createReport(buildSubmitPayload());
      setSubmitSuccess({ reportNo: result.reportNo, type: result.type });
      setErrors({});
      setSubmitError("");
      setBasicForm(createEmptyBasicForm());
      setMandatoryForm(createEmptyMandatoryForm(currentUser));
      setDraftAttachmentNo(createDraftAttachmentNo(currentUser?.userId));
      setDraftAttachments([]);
      setConfirmSubmitOpen(false);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "提交失败，请稍后重试。");
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleSubmit() {
    if (!canSubmit) {
      setSubmitError("当前账号没有提交该类型报告的权限。");
      return;
    }
    if (!validate()) return;

    setSubmitError("");
    setConfirmSubmitOpen(true);
  }

  function getSubmitConfirmMessage() {
    if (draftAttachments.length === 0) {
      return "将提交报告。本次没有待随提交转挂的未提交附件。";
    }

    return `将提交报告，并确认 ${draftAttachments.length} 个附件作为本次报告提交证据：${draftAttachments
      .map((item) => item.fileName)
      .join("、")}。确认后这些附件会进入报告处理历史。`;
  }

  function renderCheckboxGroup(options: string[], values: string[], onToggle: (next: string[]) => void) {
    return (
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => (
          <label key={option} className="flex min-h-10 items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Checkbox checked={values.includes(option)} onChange={() => onToggle(toggleArrayValue(values, option))} />
            <span>{option}</span>
          </label>
        ))}
      </div>
    );
  }

  function renderRadioGroup(name: string, options: string[], value: string, onChange: (next: string) => void) {
    return (
      <div className="flex flex-wrap gap-3">
        {options.map((option) => (
          <label key={option} className="flex min-h-10 items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Radio name={name} checked={value === option} onChange={() => onChange(option)} />
            <span>{option}</span>
          </label>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <WorkSection className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-700">
            <ShieldAlert className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{meta.title}</h2>
            <p className="leading-6 text-slate-600">{meta.description}</p>
          </div>
        </div>
        <WorkNotice>{meta.banner}</WorkNotice>
        {variant === "ANONYMOUS" ? <p className="text-sm text-slate-500">该页面不会展示个人身份字段，也不会要求登录后再填写。</p> : null}
        {!publicMode && currentUserError ? <WorkNotice tone="warning">{currentUserError}</WorkNotice> : null}
      </WorkSection>

      {submitSuccess ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700">
            已成功提交{REPORT_TYPE_LABELS[submitSuccess.type as ReportVariant] ?? "该类型"}报告，编号为 {submitSuccess.reportNo}。
          </div>
          {variant !== "ANONYMOUS" ? (
            <AttachmentCenter
              businessType="report"
              businessNo={submitSuccess.reportNo}
              title="报告附件"
              description="只读查看已随本次报告提交的附件证据。"
              allowUpload={false}
              showDrafts={false}
            />
          ) : null}
        </div>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {submitError ? <WorkNotice tone="danger">{submitError}</WorkNotice> : null}

          {!submitSuccess && variant !== "ANONYMOUS" ? (
            <AttachmentCenter
              businessType="report-draft"
              businessNo={draftAttachmentNo}
              stage="REPORT_SUBMIT"
              title="提报未提交附件区"
              description="可先上传图片、文档和录音等佐证材料。提交报告时，未提交附件会自动转挂到正式报告编号下。"
              onDraftChange={setDraftAttachments}
            />
          ) : null}

          <FormSection title="基础信息" description="三类报告共用的提交骨架。强制报告会在下方继续补充固定模板字段。">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-medium text-slate-700">报告标题 *</label>
            <FormTextInput value={basicForm.title} onChange={(event) => setBasicValue("title", event.target.value)} placeholder="请填写报告标题" />
            <FieldError message={errors.title} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">{variant === "MANDATORY" ? "事件时间 *" : "发生时间 *"}</label>
            <DateTimeConfirmField value={basicForm.occurrenceTime} onChange={(value) => setBasicValue("occurrenceTime", value)} type="datetime-local" placeholder="请选择发生时间" />
            <FieldError message={errors.occurrenceTime} />
            <p className="text-xs text-slate-500">点击整个输入框即可选择发生时间。</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">航班号{variant === "MANDATORY" ? " *" : ""}</label>
            <FormTextInput value={basicForm.flightNo} onChange={(event) => setBasicValue("flightNo", event.target.value)} placeholder={placeholders.flightNo} />
            <FieldError message={errors.flightNo} />
          </div>

          {variant === "MANDATORY" ? null : (
            <>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">发生地点 *</label>
                <FormTextInput value={basicForm.occurrenceLocation} onChange={(event) => setBasicValue("occurrenceLocation", event.target.value)} placeholder="如货站、停机坪、作业区" />
                <FieldError message={errors.occurrenceLocation} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">问题描述 *</label>
                <FormTextArea value={basicForm.description} onChange={(event) => setBasicValue("description", event.target.value)} placeholder="请描述发现的问题、隐患或建议" />
                <FieldError message={errors.description} />
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">机号</label>
            <FormTextInput value={basicForm.aircraftNo} onChange={(event) => setBasicValue("aircraftNo", event.target.value)} placeholder={placeholders.aircraftNo} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">货物类型</label>
            <FormTextInput value={basicForm.cargoType} onChange={(event) => setBasicValue("cargoType", event.target.value)} placeholder={placeholders.cargoType} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">危险品类别</label>
            <FormTextInput value={basicForm.dangerousGoodsClass} onChange={(event) => setBasicValue("dangerousGoodsClass", event.target.value)} placeholder={placeholders.dangerousGoodsClass} />
          </div>
        </div>
      </FormSection>

      {variant === "MANDATORY" ? (
        <>
          <FormSection title="1. 受理信息" description="系统生成字段，提交前可为空。">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">收件日期</label>
                <FormTextInput value={mandatoryForm.dateReceived} disabled placeholder="提交后生成" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">事件编号</label>
                <FormTextInput value={mandatoryForm.occurrenceNo} disabled placeholder="提交后生成" />
              </div>
            </div>
          </FormSection>

          <FormSection title="2. 航空器信息">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">机型及系列 *</label>
                <FormTextInput value={mandatoryForm.aircraftTypeSeries} onChange={(event) => setMandatoryValue("aircraftTypeSeries", event.target.value)} />
                <FieldError message={errors.aircraftTypeSeries} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">注册号 *</label>
                <FormTextInput value={mandatoryForm.registration} onChange={(event) => setMandatoryValue("registration", event.target.value)} />
                <FieldError message={errors.registration} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">运营人 *</label>
                <FormTextInput value={mandatoryForm.operator} onChange={(event) => setMandatoryValue("operator", event.target.value)} />
                <FieldError message={errors.operator} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">事件日期 *</label>
                <DateTimeConfirmField value={mandatoryForm.dateOfOccurrence} onChange={(value) => setMandatoryValue("dateOfOccurrence", value)} type="date" placeholder="请选择事件日期" />
                <FieldError message={errors.dateOfOccurrence} />
                <p className="text-xs text-slate-500">点击整个输入框即可选择日期。</p>
              </div>
            </div>
          </FormSection>

          <FormSection title="3. 飞行与气象信息">
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">起点 *</label>
                  <FormTextInput value={mandatoryForm.fromAirport} onChange={(event) => setMandatoryValue("fromAirport", event.target.value)} />
                  <FieldError message={errors.fromAirport} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">终点 *</label>
                  <FormTextInput value={mandatoryForm.toAirport} onChange={(event) => setMandatoryValue("toAirport", event.target.value)} />
                  <FieldError message={errors.toAirport} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">位置</label>
                  <FormTextInput value={mandatoryForm.position} onChange={(event) => setMandatoryValue("position", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">风</label>
                  <FormTextInput value={mandatoryForm.wind} onChange={(event) => setMandatoryValue("wind", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">IAS</label>
                  <FormTextInput value={mandatoryForm.ias} onChange={(event) => setMandatoryValue("ias", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">高度 (ft)</label>
                  <FormTextInput value={mandatoryForm.heightFt} onChange={(event) => setMandatoryValue("heightFt", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">OAT (°C)</label>
                  <FormTextInput value={mandatoryForm.oatCelsius} onChange={(event) => setMandatoryValue("oatCelsius", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">能见度</label>
                  <FormTextInput value={mandatoryForm.visibility} onChange={(event) => setMandatoryValue("visibility", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">使用跑道</label>
                  <FormTextInput value={mandatoryForm.runwayUsed} onChange={(event) => setMandatoryValue("runwayUsed", event.target.value)} />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">跑道状态</label>
                {renderCheckboxGroup(runwaySurfaceOptions, mandatoryForm.runwaySurfaceConditions, (next) => setMandatoryValue("runwaySurfaceConditions", next))}
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">ETOPS</label>
                  {renderRadioGroup("etops", yesNoOptions, mandatoryForm.etops, (next) => setMandatoryValue("etops", next))}
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">RVSM</label>
                  {renderRadioGroup("rvsm", yesNoOptions, mandatoryForm.rvsm, (next) => setMandatoryValue("rvsm", next))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">降水类型</label>
                {renderCheckboxGroup(precipitationTypeOptions, mandatoryForm.precipitation.types, (next) =>
                  setMandatoryValue("precipitation", { ...mandatoryForm.precipitation, types: next }),
                )}
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">降水强度</label>
                  {renderRadioGroup("precipitation-intensity", precipitationIntensityOptions, mandatoryForm.precipitation.intensity, (next) =>
                    setMandatoryValue("precipitation", { ...mandatoryForm.precipitation, intensity: next }),
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">云高 (ft)</label>
                  <FormTextInput value={mandatoryForm.cloud.heightFt} onChange={(event) => setMandatoryValue("cloud", { ...mandatoryForm.cloud, heightFt: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">云量 (8ths)</label>
                  <FormTextInput value={mandatoryForm.cloud.amountEighths} onChange={(event) => setMandatoryValue("cloud", { ...mandatoryForm.cloud, amountEighths: event.target.value })} />
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">积冰</label>
                  {renderRadioGroup("icing", icingOptions, mandatoryForm.icing, (next) => setMandatoryValue("icing", next))}
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">颠簸</label>
                  {renderRadioGroup("turbulence", turbulenceOptions, mandatoryForm.turbulence, (next) => setMandatoryValue("turbulence", next))}
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection title="4. 飞行阶段与飞行性质">
            <div className="space-y-5">
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">飞行阶段 *</label>
                {renderCheckboxGroup(mandatoryFlightPhaseOptions, mandatoryForm.flightPhases, (next) => setMandatoryValue("flightPhases", next))}
                <FieldError message={errors.flightPhases} />
              </div>
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">飞行性质 *</label>
                {renderCheckboxGroup(mandatoryNatureOfFlightOptions, mandatoryForm.natureOfFlight, (next) => setMandatoryValue("natureOfFlight", next))}
                <FieldError message={errors.natureOfFlight} />
              </div>
            </div>
          </FormSection>

          <FormSection title="5. 事件类型">
            <div className="space-y-5">
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">空管相关</label>
                {renderCheckboxGroup(mandatoryAtcOptions, mandatoryForm.occurrenceType.atcRelated, (next) =>
                  setMandatoryValue("occurrenceType", { ...mandatoryForm.occurrenceType, atcRelated: next }),
                )}
              </div>
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">机场与设施相关</label>
                {renderCheckboxGroup(mandatoryAerodromeOptions, mandatoryForm.occurrenceType.aerodromeRelated, (next) =>
                  setMandatoryValue("occurrenceType", { ...mandatoryForm.occurrenceType, aerodromeRelated: next }),
                )}
              </div>
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-700">运行与适航相关</label>
                {renderCheckboxGroup(mandatoryFlightOpsOptions, mandatoryForm.occurrenceType.flightOpsRelated, (next) =>
                  setMandatoryValue("occurrenceType", { ...mandatoryForm.occurrenceType, flightOpsRelated: next }),
                )}
              </div>
              <FieldError message={errors.occurrenceType} />
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">其他说明</label>
                <FormTextArea value={mandatoryForm.occurrenceType.otherText} onChange={(event) => setMandatoryValue("occurrenceType", { ...mandatoryForm.occurrenceType, otherText: event.target.value })} />
                <FieldError message={errors.occurrenceTypeOtherText} />
              </div>
            </div>
          </FormSection>

          <FormSection title="6. 事件说明">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">事件描述 *</label>
              <FormTextArea value={mandatoryForm.occurrenceDescription} onChange={(event) => setMandatoryValue("occurrenceDescription", event.target.value)} />
              <FieldError message={errors.occurrenceDescription} />
            </div>
          </FormSection>

          <FormSection title="7. 维修工程信息">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">维修工程详情</label>
                <FormTextArea value={mandatoryForm.maintenanceEngineeringDetails} onChange={(event) => setMandatoryValue("maintenanceEngineeringDetails", event.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">发动机型号/系列</label>
                <FormTextInput value={mandatoryForm.engineTypeSeries} onChange={(event) => setMandatoryValue("engineTypeSeries", event.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">部件/组件</label>
                <FormTextInput value={mandatoryForm.componentPart} onChange={(event) => setMandatoryValue("componentPart", event.target.value)} />
                <FieldError message={errors.componentPart} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">制造商</label>
                <FormTextInput value={mandatoryForm.manufacturer} onChange={(event) => setMandatoryValue("manufacturer", event.target.value)} />
                <FieldError message={errors.manufacturer} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">件号</label>
                <FormTextInput value={mandatoryForm.partNo} onChange={(event) => setMandatoryValue("partNo", event.target.value)} />
                <FieldError message={errors.partNo} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">序列号</label>
                <FormTextInput value={mandatoryForm.serialNo} onChange={(event) => setMandatoryValue("serialNo", event.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">手册引用</label>
                <FormTextInput value={mandatoryForm.manualRef} onChange={(event) => setMandatoryValue("manualRef", event.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-700">大修/修理机构</label>
                <FormTextInput value={mandatoryForm.componentOhRepairOrg} onChange={(event) => setMandatoryValue("componentOhRepairOrg", event.target.value)} />
              </div>
            </div>
          </FormSection>

          <FormSection title="8. 利用率与签署信息">
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">航空器小时数</label>
                  <FormTextInput value={mandatoryForm.aircraftUtilisation.hours} onChange={(event) => setMandatoryValue("aircraftUtilisation", { ...mandatoryForm.aircraftUtilisation, hours: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">航空器循环数</label>
                  <FormTextInput value={mandatoryForm.aircraftUtilisation.cycles} onChange={(event) => setMandatoryValue("aircraftUtilisation", { ...mandatoryForm.aircraftUtilisation, cycles: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">航空器起落数</label>
                  <FormTextInput value={mandatoryForm.aircraftUtilisation.landings} onChange={(event) => setMandatoryValue("aircraftUtilisation", { ...mandatoryForm.aircraftUtilisation, landings: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">航空器总计</label>
                  <FormTextInput value={mandatoryForm.aircraftUtilisation.total} onChange={(event) => setMandatoryValue("aircraftUtilisation", { ...mandatoryForm.aircraftUtilisation, total: event.target.value })} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">部件小时数</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.hours} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, hours: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">部件循环数</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.cycles} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, cycles: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">部件起落数</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.landings} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, landings: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">部件总计</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.total} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, total: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">自大修后</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.sinceOhRepair} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, sinceOhRepair: event.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">自检查后</label>
                  <FormTextInput value={mandatoryForm.engineComponentUtilisation.sinceInspection} onChange={(event) => setMandatoryValue("engineComponentUtilisation", { ...mandatoryForm.engineComponentUtilisation, sinceInspection: event.target.value })} />
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">Report 原件/副本 *</label>
                  {renderRadioGroup("report-kind", reportKindOptions, mandatoryForm.reportKind, (next) => setMandatoryValue("reportKind", next))}
                  <FieldError message={errors.reportKind} />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">Investigation 状态 *</label>
                  {renderRadioGroup("investigation-status", investigationStatusOptions, mandatoryForm.investigationStatus, (next) => setMandatoryValue("investigationStatus", next))}
                  <FieldError message={errors.investigationStatus} />
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">是否持有飞行数据记录</label>
                  {renderRadioGroup("fdr-held", yesNoOptions, mandatoryForm.flightDataRecordHeld, (next) => setMandatoryValue("flightDataRecordHeld", next))}
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-medium text-slate-700">是否已通知制造商</label>
                  {renderRadioGroup("manufacturer-advised", yesNoOptions, mandatoryForm.manufacturerAdvised, (next) => setMandatoryValue("manufacturerAdvised", next))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">需进一步行动单位</label>
                  <FormTextInput value={mandatoryForm.furtherActionRequiredBy} onChange={(event) => setMandatoryValue("furtherActionRequiredBy", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">部门/传真</label>
                  <FormTextInput value={mandatoryForm.divisionFax} onChange={(event) => setMandatoryValue("divisionFax", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">姓名 *</label>
                  <FormTextInput value={mandatoryForm.reporterName} onChange={(event) => setMandatoryValue("reporterName", event.target.value)} />
                  <FieldError message={errors.reporterName} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">职务 *</label>
                  <FormTextInput value={mandatoryForm.reporterPosition} onChange={(event) => setMandatoryValue("reporterPosition", event.target.value)} />
                  <FieldError message={errors.reporterPosition} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">雇主名称 *</label>
                  <FormTextInput value={mandatoryForm.employerName} onChange={(event) => setMandatoryValue("employerName", event.target.value)} />
                  <FieldError message={errors.employerName} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">签名</label>
                  <FormTextInput value={mandatoryForm.signature} onChange={(event) => setMandatoryValue("signature", event.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">日期 *</label>
                  <DateTimeConfirmField value={mandatoryForm.reportDate} onChange={(value) => setMandatoryValue("reportDate", value)} type="date" placeholder="请选择签署日期" />
                  <FieldError message={errors.reportDate} />
                  <p className="text-xs text-slate-500">点击整个输入框即可选择日期。</p>
                </div>
              </div>
            </div>
          </FormSection>

          <FormSection title="提交前摘要确认" description="提交前请核对核心字段是否完整。">
            <div className="grid gap-3 md:grid-cols-2">
              <SummaryField label="报告标题" value={basicForm.title} />
              <SummaryField label="事件时间" value={basicForm.occurrenceTime} />
              <SummaryField label="航班号" value={basicForm.flightNo} />
              <SummaryField label="机型 / 注册号" value={`${mandatoryForm.aircraftTypeSeries || "-"} / ${mandatoryForm.registration || "-"}`} />
              <SummaryField label="飞行阶段" value={mandatoryForm.flightPhases.join("、")} />
              <SummaryField label="飞行性质" value={mandatoryForm.natureOfFlight.join("、")} />
              <div className="md:col-span-2">
                <SummaryField
                  label="事件类型摘要"
                  value={[
                    ...mandatoryForm.occurrenceType.atcRelated,
                    ...mandatoryForm.occurrenceType.aerodromeRelated,
                    ...mandatoryForm.occurrenceType.flightOpsRelated,
                  ].join("、")}
                />
              </div>
              <SummaryField label="是否填写维修工程区" value={mandatoryForm.maintenanceEngineeringDetails || mandatoryForm.componentPart ? "是" : "否"} />
              <SummaryField label="报告人" value={`${mandatoryForm.reporterName || "-"} / ${mandatoryForm.reporterPosition || "-"}`} />
              <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-6 text-slate-500">
                请确认上述强制报告内容真实、完整并符合制度要求。
              </div>
            </div>
          </FormSection>
        </>
      ) : null}

        </div>

        {!submitSuccess ? (
          <WorkRail>
            <WorkSection className="space-y-4">
              <WorkSectionIntro title="提交操作" description="当前页只保留真实提交动作，不新增草稿或额外流程入口。" />
              {!canSubmit ? <WorkNotice tone="warning">当前账号没有提交该类型报告的权限。</WorkNotice> : null}
              {variant === "MANDATORY" ? (
                <WorkNotice>
                  强制报告采用单页长表单提交方式。请先完成左侧字段，再执行最终提交。
                </WorkNotice>
              ) : null}
              {canSubmit ? (
                <Button type="primary" theme="solid" loading={submitting} onClick={() => void handleSubmit()} disabled={submitting} className="min-w-40">
                  {meta.submitText}
                </Button>
              ) : null}
            </WorkSection>
          </WorkRail>
        ) : null}
      </div>
      <SmsConfirmModal
        open={confirmSubmitOpen}
        title="确认提交报告"
        message={getSubmitConfirmMessage()}
        confirmText="确认提交"
        loading={submitting}
        onConfirm={() => void submitReport()}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </div>
  );
}
