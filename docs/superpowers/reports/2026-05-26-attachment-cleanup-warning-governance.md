# 历史异常附件清理 Warning 治理报告

日期：2026-05-26

基线：

- `D:\sms\docs\superpowers\reports\2026-05-26-safety-report-rectification-final-audit.md`
- `D:\sms\src\main\java\com\cargoair\sms\support\application\AttachmentCommandService.java`
- `D:\sms\src\main\java\com\cargoair\sms\support\api\FileStorageService.java`
- `D:\sms\src\test\java\com\cargoair\sms\AttachmentEvidenceIntegrationTests.java`

## 1. 来源、影响范围和触发路径

MySQL 测试日志中的 warning：

```text
AttachmentCommandService Failed to delete discarded attachment file
IllegalArgumentException: 非法文件标识
```

来源为历史测试/历史数据中已存在的附件元数据：

```text
status = DISCARDED
deleted_flag = 0
file_key like report-draft/.../../stored*.txt
```

触发路径：

```text
AttachmentCleanupJob.cleanupExpiredUnsubmittedAttachments
-> AttachmentCommandService.cleanupExpiredUnsubmittedAttachments
-> AttachmentCommandService.retryDiscardedFileCleanup
-> AttachmentCommandService.deleteStoredFileIfPossible
-> FileStorageService.deleteByFileKey
-> IllegalArgumentException: 非法文件标识
```

根因：

- `FileStorageService.deleteByFileKey` 正确拒绝包含 `..` 的非法 fileKey。
- `retryDiscardedFileCleanup` 原本只尝试删除文件，没有在成功删除或可安全跳过时把 `DISCARDED + ACTIVE` 元数据标记为已清理。
- 因此历史异常记录会被定时任务反复扫描，持续产生 warning。

影响范围：

- 影响对象限于未提交草稿附件或已丢弃附件的历史异常元数据。
- 不影响已提交附件的只读展示。
- 不放宽报告提交、动作附件确认、下载、归档和详情聚合的 fileKey 校验。

## 2. 处理方案

采用代码容错方案，不删除历史业务数据，不清空 MySQL，不重跑破坏性初始化：

1. 对 `DISCARDED + ACTIVE` 的清理重试，若文件删除成功，统一把附件元数据软标记为 `deleted_flag = 1`，避免重复扫描。
2. 若 `FileStorageService.deleteByFileKey` 因非法 fileKey 抛出 `IllegalArgumentException`，视为该历史丢弃附件无法安全定位物理文件，不再尝试路径删除，只记录一次 info，并软标记为 `deleted_flag = 1`。
3. 只处理已丢弃附件清理路径，不改变 `DRAFT` 提交确认、`CONFIRMED` 只读展示、文件下载和上传路径校验。

该方案保留附件硬规则：

- 新上传仍通过 `FileStorageService.store` 生成安全 fileKey。
- 报告草稿附件提交仍通过 `validateReportDraftsReady` 和 `reownerReportDraftFileKey` 校验。
- 非法 fileKey 仍不能下载，仍不能作为已提交附件绕过校验。
- 已提交业务附件不参与该软清理分支。

## 3. 新增回归测试

新增 MySQL profile 测试：

```text
AttachmentEvidenceIntegrationTests.shouldRetireDiscardedAttachmentWithMalformedHistoricalFileKeyFromCleanupRetry
```

覆盖内容：

- 构造 `DISCARDED + deleted_flag = 0 + ../ fileKey` 的历史异常附件元数据。
- 执行 `retryDiscardedFileCleanup()`。
- 验证记录仍为 `DISCARDED`，但 `deleted_flag` 变为 `1`，fileKey 原值保留。

RED 结果：

```text
expected: 1
 but was: 0
```

GREEN 结果：

```text
Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
```

本轮 MySQL 回归结果：

```text
AttachmentEvidenceIntegrationTests,RiskManagementIntegrationTests:
Tests run: 38, Failures: 0, Errors: 0, Skipped: 0

SmsWorkflowIntegrationTests,ReportTransitionIntegrationTests,EventInvestigationIntegrationTests,AuditManagementIntegrationTests:
Tests run: 28, Failures: 0, Errors: 0, Skipped: 0
```

## 4. 发布前完整回归命令清单

后端 MySQL 核心流程：

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn "-Dtest=SmsWorkflowIntegrationTests,ReportTransitionIntegrationTests,EventInvestigationIntegrationTests,AuditManagementIntegrationTests" test "-Dspring.profiles.active=mysql"
```

附件、风险和统一整改来源补充回归：

```powershell
$env:SMS_DB_USERNAME='root'
$env:SMS_DB_PASSWORD='admin123'
mvn "-Dtest=AttachmentEvidenceIntegrationTests,RiskManagementIntegrationTests" test "-Dspring.profiles.active=mysql"
```

前端构建：

```powershell
cd D:\sms\frontend
& 'D:\nodejs\npm.cmd' run build
```

浏览器 9 角色真实点击验收：

```powershell
cd D:\sms\frontend
& 'D:\nodejs\npm.cmd' run audit:safety-flow:click
& 'D:\nodejs\npm.cmd' run audit:safety-flow:click-records -- D:\sms\target\playwright-safety-flow-click-<run-id>
```

本轮已复核既有 9 角色点击记录：

```text
runDir=D:\sms\target\playwright-safety-flow-click-2026-05-25T16-33-48-482Z
records=44
uiSubmissions=46
roles=9
accounts=8
apiResponses=94
browserErrors=0
```

验收记录重点检查：

- 报告提交人：`cargo.supervisor`
- 信息管理员：`sms.admin`
- 系统接口人：`cargo.contact`
- 普通责任人：`cargo.supervisor`
- 处室负责人：`cargo.officelead`
- 安全处室负责人：`safety.officelead`
- 系统负责人：`cargo.manager`
- 安全系统接口人：`safety.contact`
- 安全审计员：`safety.auditor`
- `cargo.supervisor` 必须分别以报告提交人和普通责任人身份记录。
- 页面文本不得出现 `actionNo`、`attachmentNo`、`fileKey`、`evidenceKey`、`sys_user.id`。

## 5. 剩余风险

1. 本次方案不会尝试删除包含 `..` 的历史异常物理文件路径；这是有意的安全边界。若存在孤立物理文件，需要后续通过受控运维脚本按白名单目录单独治理。
2. 历史异常 `DISCARDED` 元数据会被软标记为已清理，不会再进入普通只读附件区；这与未提交草稿清理语义一致，不影响已提交业务证据。
3. 发布前仍需按第 4 节完整命令清单执行一次全量回归。
