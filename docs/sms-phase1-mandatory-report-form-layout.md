# SMS 一期强制报告前端页面分组原型说明

## 1. 页面定位

页面名称：
- `强制报告`

页面标题：
- `强制报告`

页面说明文案：
- 用于提交制度要求必须上报的事件或不安全情况，按固定模板采集运行、气象、事件分类、维修工程与签署信息。

顶部固定提示：
- `强制报告固定模板`
- `本表单基于 AACM Occurrence Report 第 1 页设计，一期仅实现第一页内容。`
- `带 * 字段为一期核心必填。`

## 2. 页面结构

页面采用：
- 单页滚动
- 分组卡片展示
- 不做多步骤
- 不做纸质双栏复刻

分组顺序固定如下：
1. 受理信息
2. 航空器信息
3. 飞行与气象信息
4. 飞行阶段与飞行性质
5. 事件类型
6. 事件说明
7. 维修工程信息
8. 利用率与签署信息

## 3. 各组展示字段与交互方式

### 3.1 受理信息

展示字段：
- 收件日期
- 事件编号

交互方式：
- 只读展示
- 新建时若没有后端值，可显示“提交后生成”

### 3.2 航空器信息

展示字段：
- 机型及系列
- 注册号
- 运营人
- 事件日期

交互方式：
- 文本输入
- 日期选择器

### 3.3 飞行与气象信息

展示字段：
- 航班号
- 时间
- 起点
- 终点
- 位置
- 风
- IAS
- 高度
- OAT
- 能见度
- 使用跑道
- 跑道状态
- ETOPS
- RVSM
- 降水类型
- 降水强度
- 云高
- 云量
- 积冰
- 颠簸

交互方式：
- 文本输入
- 数字输入
- 日期时间选择
- 跑道状态、降水类型使用复选框组
- ETOPS、RVSM、降水强度、积冰、颠簸使用单选
- 云况使用内联复合字段

### 3.4 飞行阶段与飞行性质

展示字段：
- 飞行阶段
- 飞行性质

交互方式：
- 两组复选框
- 各组至少选择一项

### 3.5 事件类型

展示字段：
- 空管相关事件
- 机场与设施相关事件
- 运行与适航相关事件
- 其他事件说明

交互方式：
- 三组复选框
- 其他说明文本域
- 三组事件类型总计至少选择一项
- 选择 `Others` 或 `Other In-Flight Emergency` 时，强制填写补充说明

### 3.6 事件说明

展示字段：
- 事件描述

交互方式：
- 大文本域
- 单独卡片强调
- 作为核心必填

### 3.7 维修工程信息

展示字段：
- 维修工程详情
- 发动机型号/系列
- 部件/组件
- 制造商
- 件号
- 序列号
- 手册引用
- 大修/修理机构

交互方式：
- 说明性大文本域
- 多个文本输入
- 填写维修工程区核心字段后，触发最小组合校验

### 3.8 利用率与签署信息

展示字段：
- 航空器利用率
- 发动机/部件利用率
- 报告类型 Original/Supplied
- 调查状态 Open/Close/Nil
- 是否持有飞行数据记录
- 是否已通知制造商
- 需进一步行动单位
- 部门/传真
- 姓名
- 职务
- 雇主名称
- 签名
- 日期

交互方式：
- 利用率字段采用复合内联输入
- Yes/No 与状态字段使用单选
- 签名一期先作为文本输入

## 4. 校验触发方式

校验策略：
- 失焦校验
- 提交时全量校验
- 分组顶部显示错误摘要
- 字段下方显示具体错误

核心必填校验：
- 机型及系列
- 注册号
- 运营人
- 事件日期
- 航班号
- 时间
- 起点
- 终点
- 飞行阶段至少一项
- 飞行性质至少一项
- 事件类型至少一项
- 事件描述
- Report 原件/副本
- Investigation 状态
- Name
- Position
- Name of Employer
- Date

条件必填校验：
- 选择 `Others` 或 `Other In-Flight Emergency` 时，补充说明必填
- 填写维修工程字段后，需补齐最小组合：
  - 部件/组件
  - 制造商
  - 件号
- 利用率字段必须为非负数

## 5. 提交前摘要确认

提交前必须出现摘要确认区，展示：
- 报告标题
- 事件日期与时间
- 航班号
- 机型及注册号
- 飞行阶段
- 飞行性质
- 事件类型摘要
- 是否填写维修工程区
- 报告人姓名 / 职务 / 雇主

确认文案：
- `请确认上述强制报告内容真实、完整并符合制度要求。`

## 6. 提交载荷结构

基础提交对象：

```json
{
  "type": "MANDATORY",
  "title": "xxxx",
  "description": "xxxx",
  "occurrenceTime": "2026-04-21T09:30:00+08:00",
  "occurrenceLocation": "xxxx",
  "flightNo": "xxxx",
  "aircraftNo": "xxxx",
  "cargoType": "xxxx",
  "dangerousGoodsClass": "xxxx",
  "channel": "WEB",
  "mandatoryForm": {}
}
```

扩展对象：
- `mandatoryForm`

后端最终存储：
- 通用字段进入 `sms_report`
- `mandatoryForm` 进入 `report_meta`

## 7. 默认实施项

- 只实现 `Page 1`
- 不做草稿箱
- 不做复杂配置平台
- 不做纸面双栏复刻
- 不做附件强依赖校验，但页面可预留“附件上传后续补充”提示
- 页面以中文主标签加必要英文辅助标签呈现
- 后续若要做 PDF 导出，再单独做纸面映射

## 8. 推荐前端实现拆分

建议组件结构：
- `MandatoryReportPage`
- `MandatoryReportForm`
- `MandatoryReportAcceptanceSection`
- `MandatoryReportAircraftSection`
- `MandatoryReportFlightWeatherSection`
- `MandatoryReportContextSection`
- `MandatoryReportOccurrenceTypeSection`
- `MandatoryReportDescriptionSection`
- `MandatoryReportMaintenanceSection`
- `MandatoryReportUtilisationSection`
- `MandatoryReportSummaryConfirm`

要求：
- 页面主文件只负责编排
- 每个分组独立组件化
- 校验规则集中维护
- 提交载荷转换集中维护
