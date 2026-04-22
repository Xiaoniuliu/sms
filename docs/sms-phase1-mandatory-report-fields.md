# SMS 一期强制报告字段清单表

## 1. 说明

本文档用于把 AACM `Occurrence Report` 模板第一页转换成系统可实施字段，供以下实现直接使用：
- 前端表单字段模型
- 前端校验规则
- 后端请求对象扩展
- `report_meta` / `extraFields` 存储结构
- 详情页回显

实施边界：
- 仅覆盖 AACM 模板 `Page 1`
- 采用“核心必填 + 条件必填 + 其余可选”
- 通用字段进入 `sms_report`
- 强制报告专属字段进入 `report_meta` / `extraFields`
- 一期建议以 JSON 对象存储，不拆主表多列

## 2. 字段清单

| 原表序号 | 原表英文名称 | 中文字段名 | 系统字段编码 | 分组 | 字段类型 | 是否必填 | 条件必填规则 | 选项值 | 一期是否实现 | 存储位置 | 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SYS-1 | Date received | 收件日期 | dateReceived | 受理信息 | date | 否 | 系统受理时生成 | - | 是 | report_meta | 前端只读展示 |
| SYS-2 | Occurrence No. | 事件编号 | occurrenceNo | 受理信息 | text | 否 | 系统生成 | - | 是 | sms_report.report_no | 与报告编号对齐 |
| 1 | Aircraft Type and Series | 机型及系列 | aircraftTypeSeries | 航空器信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 2 | Registration | 注册号 | registration | 航空器信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 3 | Operator | 运营人 | operator | 航空器信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 4 | Date of Occurrence | 事件日期 | dateOfOccurrence | 航空器信息 | date | 是 | - | - | 是 | report_meta | 核心必填 |
| 5 | Flight No. | 航班号 | flightNo | 飞行与气象信息 | text | 是 | - | - | 是 | sms_report.flight_no | 通用字段 |
| 6 | Time | 时间 | occurrenceTime | 飞行与气象信息 | datetime | 是 | - | - | 是 | sms_report.occurrence_time | 通用字段 |
| 7 | From | 起点 | fromAirport | 飞行与气象信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 8 | To | 终点 | toAirport | 飞行与气象信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 9 | Position | 位置 | position | 飞行与气象信息 | text | 否 | - | - | 是 | report_meta | 可选 |
| 10 | Wind | 风 | wind | 飞行与气象信息 | text | 否 | - | - | 是 | report_meta | 可选 |
| 11 | IAS | 指示空速 | ias | 飞行与气象信息 | number | 否 | - | - | 是 | report_meta | 单位 kts |
| 12 | Height | 高度 | heightFt | 飞行与气象信息 | number | 否 | - | - | 是 | report_meta | 单位 ft |
| 13 | O.A.T. | 外界气温 | oatCelsius | 飞行与气象信息 | number | 否 | - | - | 是 | report_meta | 单位 °C |
| 14 | Visibility | 能见度 | visibility | 飞行与气象信息 | text | 否 | - | - | 是 | report_meta | 可选 |
| 15-A | Runway Used | 使用跑道 | runwayUsed | 飞行与气象信息 | text | 否 | - | - | 是 | report_meta | 跑道编号或描述 |
| 15-B | Runway Dry/Wet/Ice/Snow/Slush | 跑道状态 | runwaySurfaceConditions | 飞行与气象信息 | checkbox-group | 否 | - | Dry, Wet, Ice, Snow, Slush | 是 | report_meta | 多选数组 |
| 16 | ETOPS | ETOPS | etops | 飞行与气象信息 | radio | 否 | - | Yes, No | 是 | report_meta | 单选 |
| 17 | RVSM | RVSM | rvsm | 飞行与气象信息 | radio | 否 | - | Yes, No | 是 | report_meta | 单选 |
| 18-A | Precipitation Type | 降水类型 | precipitation.types | 飞行与气象信息 | checkbox-group | 否 | - | Rain, Snow, Sleet, Hail | 是 | report_meta | 多选数组 |
| 18-B | Precipitation Intensity | 降水强度 | precipitation.intensity | 飞行与气象信息 | radio | 否 | 选择了降水类型后建议补充 | Light, Mod, Heavy | 是 | report_meta | 单选 |
| 19-A | Cloud Type Height/ft | 云高 | cloud.heightFt | 飞行与气象信息 | number | 否 | - | - | 是 | report_meta | 复合对象 |
| 19-B | Cloud Type Amount/8ths | 云量 | cloud.amountEighths | 飞行与气象信息 | number | 否 | - | - | 是 | report_meta | 复合对象 |
| 20 | Icing | 积冰 | icing | 飞行与气象信息 | radio | 否 | - | Light, Mod, Heavy | 是 | report_meta | 单选 |
| 21 | Turbulence | 颠簸 | turbulence | 飞行与气象信息 | radio | 否 | - | Light, Mod, Severe, Extreme | 是 | report_meta | 单选 |
| 22 | Flight Phase | 飞行阶段 | flightPhases | 飞行阶段与飞行性质 | checkbox-group | 是 | 至少选择一项 | Taxying, Take-off, Init Climb, Climb, Cruise, Descent, Holding, Approach, Landing, Missed App., Circuit, Aerobatics, Hover, Parked | 是 | report_meta | 核心必填，多选 |
| 23 | Nature of Flight | 飞行性质 | natureOfFlight | 飞行阶段与飞行性质 | checkbox-group | 是 | 至少选择一项 | Sch Pax, Non-Sch Pax, Sch Freight, Non-Sch Freight, Survey, Pleasure, Check/Calibration, Business, Club/Group, Private, Positioning, Ferry, Test, Training | 是 | report_meta | 核心必填，多选 |
| 24 | Air Traffic Related | 空管相关事件 | occurrenceType.atcRelated | 事件类型 | checkbox-group | 否 | 三类事件至少选择一项 | ATC Incident Involving Safety, ATC Procedures, Separation, Air Space, R/T Communication, ATC Equipment, Met. Services, Information, Foreign Object, Undershoot/Overshoot | 是 | report_meta | 多选数组 |
| 25 | Aerodrome & Facilities Related | 机场与设施相关事件 | occurrenceType.aerodromeRelated | 事件类型 | checkbox-group | 否 | 三类事件至少选择一项 | Aircraft/Vehicles/Grnd Equip Collision, Aerodrome Lighting/Marking, Obstructions, Apron Blast, Aerodrome Facilities, Birdstrike, Nav. Aids, Aerodrome Security, Other Aerodrome Incident | 是 | report_meta | 多选数组 |
| 26 | Flight Ops & Airworthiness Related | 运行与适航相关事件 | occurrenceType.flightOpsRelated | 事件类型 | checkbox-group | 否 | 三类事件至少选择一项 | Flight Operations Procedures, Aircraft Engineering/Maint./Airworthiness, Other In-Flight Emergency | 是 | report_meta | 多选数组 |
| 27 | Others (pls indicate) | 其他事件说明 | occurrenceType.otherText | 事件类型 | textarea | 否 | 选中 `Others` 或 `Other In-Flight Emergency` 时必填 | - | 是 | report_meta | 条件必填 |
| 28 | Description of the Occurrence | 事件描述 | occurrenceDescription | 事件说明 | textarea | 是 | - | - | 是 | sms_report.description | 核心必填 |
| 29-A | Maintenance/Engineering Details | 维修工程详情 | maintenanceEngineeringDetails | 维修工程信息 | textarea | 否 | 填写维修工程区后建议补充 | - | 是 | report_meta | 说明性字段 |
| 29-B | Engine Type/Series | 发动机型号/系列 | engineTypeSeries | 维修工程信息 | text | 否 | 填了维修工程区任一核心字段后需补齐最小组合 | - | 是 | report_meta | 条件必填组 |
| 29-C | Component/Part | 部件/组件 | componentPart | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 条件必填组 |
| 29-D | Manufacturer | 制造商 | manufacturer | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 条件必填组 |
| 29-E | Part No. | 件号 | partNo | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 条件必填组 |
| 29-F | Serial No. | 序列号 | serialNo | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 可选增强字段 |
| 29-G | Manual Ref. | 手册引用 | manualRef | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 可选增强字段 |
| 29-H | Component OH/Repair Org. | 大修/修理机构 | componentOhRepairOrg | 维修工程信息 | text | 否 | 同上 | - | 是 | report_meta | 可选增强字段 |
| 30-A | Utilisation - Aircraft Hours | 航空器小时数 | aircraftUtilisation.hours | 利用率与签署信息 | number | 否 | 填写后必须为非负数 | - | 是 | report_meta | 复合对象 |
| 30-B | Utilisation - Aircraft Cycles | 航空器循环数 | aircraftUtilisation.cycles | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 30-C | Utilisation - Aircraft Landings | 航空器起落数 | aircraftUtilisation.landings | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 30-D | Utilisation - Aircraft Total | 航空器总计 | aircraftUtilisation.total | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 31-A | Utilisation - Engine/Component Hours | 发动机/部件小时数 | engineComponentUtilisation.hours | 利用率与签署信息 | number | 否 | 填写后必须为非负数 | - | 是 | report_meta | 复合对象 |
| 31-B | Utilisation - Engine/Component Cycles | 发动机/部件循环数 | engineComponentUtilisation.cycles | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 31-C | Utilisation - Engine/Component Landings | 发动机/部件起落数 | engineComponentUtilisation.landings | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 31-D | Utilisation - Engine/Component Total | 发动机/部件总计 | engineComponentUtilisation.total | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 31-E | Since OH/Repair | 自大修/修理后 | engineComponentUtilisation.sinceOhRepair | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 31-F | Since Inspection | 自检查后 | engineComponentUtilisation.sinceInspection | 利用率与签署信息 | number | 否 | 同上 | - | 是 | report_meta | 复合对象 |
| 32 | Report Original/Supplied | 报告类型 | reportKind | 利用率与签署信息 | radio | 是 | - | Original, Supplied | 是 | report_meta | 核心必填 |
| 33 | Investigation Open/Close/Nil | 调查状态 | investigationStatus | 利用率与签署信息 | radio | 是 | - | Open, Close, Nil | 是 | report_meta | 核心必填 |
| 34 | Flight Data Record Held | 是否持有飞行数据记录 | flightDataRecordHeld | 利用率与签署信息 | radio | 否 | - | Yes, No | 是 | report_meta | 可选 |
| 35 | Manufacturer Advised | 是否已通知制造商 | manufacturerAdvised | 利用率与签署信息 | radio | 否 | - | Yes, No | 是 | report_meta | 可选 |
| 36 | Further Action Required By | 需进一步行动单位 | furtherActionRequiredBy | 利用率与签署信息 | text | 否 | - | - | 是 | report_meta | 可选 |
| 37 | Division/Fax | 部门/传真 | divisionFax | 利用率与签署信息 | text | 否 | - | - | 是 | report_meta | 可选 |
| 38 | Name | 姓名 | reporterName | 利用率与签署信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 39 | Position | 职务 | reporterPosition | 利用率与签署信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 40 | Name of Employer | 雇主名称 | employerName | 利用率与签署信息 | text | 是 | - | - | 是 | report_meta | 核心必填 |
| 41 | Signature | 签名 | signature | 利用率与签署信息 | text | 否 | 一期先不做电子签名，仅文本保留 | - | 是 | report_meta | 可选 |
| 42 | Date | 日期 | reportDate | 利用率与签署信息 | date | 是 | - | - | 是 | report_meta | 核心必填 |

## 3. 必填规则汇总

核心必填字段：
- `aircraftTypeSeries`
- `registration`
- `operator`
- `dateOfOccurrence`
- `flightNo`
- `occurrenceTime`
- `fromAirport`
- `toAirport`
- `flightPhases`
- `natureOfFlight`
- 至少一个事件类型
- `occurrenceDescription`
- `reportKind`
- `investigationStatus`
- `reporterName`
- `reporterPosition`
- `employerName`
- `reportDate`

条件必填：
- 选择 `Others` 或 `Other In-Flight Emergency` 时，`occurrenceType.otherText` 必填。
- 填了维修工程区任一核心字段后，需至少补齐：
  - `componentPart`
  - `manufacturer`
  - `partNo`
- 利用率字段填写后必须为非负数。

## 4. 存储结构建议

通用字段继续进入 `sms_report`：
- `reportNo`
- `reportType`
- `title`
- `description`
- `occurrenceTime`
- `flightNo`
- `submitChannel`

强制报告专属字段进入 `report_meta` / `extraFields`：

```json
{
  "mandatoryForm": {
    "dateReceived": "",
    "occurrenceNo": "",
    "aircraftTypeSeries": "",
    "registration": "",
    "operator": "",
    "dateOfOccurrence": "",
    "fromAirport": "",
    "toAirport": "",
    "position": "",
    "wind": "",
    "ias": null,
    "heightFt": null,
    "oatCelsius": null,
    "visibility": "",
    "runwayUsed": "",
    "runwaySurfaceConditions": [],
    "etops": "",
    "rvsm": "",
    "precipitation": {
      "types": [],
      "intensity": ""
    },
    "cloud": {
      "heightFt": null,
      "amountEighths": null
    },
    "icing": "",
    "turbulence": "",
    "flightPhases": [],
    "natureOfFlight": [],
    "occurrenceType": {
      "atcRelated": [],
      "aerodromeRelated": [],
      "flightOpsRelated": [],
      "otherText": ""
    },
    "maintenanceEngineeringDetails": "",
    "engineTypeSeries": "",
    "componentPart": "",
    "manufacturer": "",
    "partNo": "",
    "serialNo": "",
    "manualRef": "",
    "componentOhRepairOrg": "",
    "aircraftUtilisation": {
      "hours": null,
      "cycles": null,
      "landings": null,
      "total": null
    },
    "engineComponentUtilisation": {
      "hours": null,
      "cycles": null,
      "landings": null,
      "total": null,
      "sinceOhRepair": null,
      "sinceInspection": null
    },
    "reportKind": "",
    "investigationStatus": "",
    "flightDataRecordHeld": "",
    "manufacturerAdvised": "",
    "furtherActionRequiredBy": "",
    "divisionFax": "",
    "reporterName": "",
    "reporterPosition": "",
    "employerName": "",
    "signature": "",
    "reportDate": ""
  }
}
```

## 5. 默认实施口径

- 只实现 `Page 1`
- 不做草稿箱
- 不做附件强依赖校验，但允许预留附件提示位
- 不拆成大量主表字段
- 页面以中文为主，英文为辅助标签
- 后续若做 PDF 导出，再单独做纸面映射
