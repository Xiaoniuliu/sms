import type { CurrentUser, MandatoryReportForm } from "@/lib/sms-types";

export const mandatoryFlightPhaseOptions = [
  "滑行",
  "起飞",
  "初始爬升",
  "爬升",
  "巡航",
  "下降",
  "等待",
  "进近",
  "着陆",
  "复飞",
  "盘旋",
  "特技飞行",
  "悬停",
  "停场",
];

export const mandatoryNatureOfFlightOptions = [
  "定期客运",
  "非定期客运",
  "定期货运",
  "非定期货运",
  "航测",
  "娱乐飞行",
  "校验飞行",
  "公务飞行",
  "俱乐部/团体",
  "私人飞行",
  "调机",
  "调渡",
  "测试飞行",
  "训练飞行",
];

export const mandatoryAtcOptions = [
  "涉及安全的空管事件",
  "空管程序",
  "间隔问题",
  "空域问题",
  "陆空通信",
  "空管设备",
  "气象服务",
  "情报服务",
  "外来物",
  "冲出/短于跑道",
];

export const mandatoryAerodromeOptions = [
  "航空器/车辆/地面设备碰撞",
  "机场灯光/标志",
  "障碍物",
  "机坪喷流",
  "机场设施",
  "鸟击",
  "导航设施",
  "机场安保",
  "其他机场事件",
];

export const mandatoryFlightOpsOptions = [
  "飞行运行程序",
  "航空器维修/适航",
  "其他空中紧急情况",
];

export const runwaySurfaceOptions = ["干", "湿", "冰", "雪", "雪浆"];
export const precipitationTypeOptions = ["雨", "雪", "雨夹雪", "冰雹"];
export const precipitationIntensityOptions = ["轻", "中", "重"];
export const icingOptions = ["轻", "中", "重"];
export const turbulenceOptions = ["轻度", "中度", "严重", "极强"];
export const yesNoOptions = ["是", "否"];
export const reportKindOptions = ["原件", "补交件"];
export const investigationStatusOptions = ["进行中", "已关闭", "无"];

export function createEmptyMandatoryForm(currentUser?: CurrentUser | null): MandatoryReportForm {
  return {
    dateReceived: "",
    occurrenceNo: "",
    aircraftTypeSeries: "",
    registration: "",
    operator: "",
    dateOfOccurrence: "",
    fromAirport: "",
    toAirport: "",
    position: "",
    wind: "",
    ias: "",
    heightFt: "",
    oatCelsius: "",
    visibility: "",
    runwayUsed: "",
    runwaySurfaceConditions: [],
    etops: "",
    rvsm: "",
    precipitation: {
      types: [],
      intensity: "",
    },
    cloud: {
      heightFt: "",
      amountEighths: "",
    },
    icing: "",
    turbulence: "",
    flightPhases: [],
    natureOfFlight: [],
    occurrenceType: {
      atcRelated: [],
      aerodromeRelated: [],
      flightOpsRelated: [],
      otherText: "",
    },
    occurrenceDescription: "",
    maintenanceEngineeringDetails: "",
    engineTypeSeries: "",
    componentPart: "",
    manufacturer: "",
    partNo: "",
    serialNo: "",
    manualRef: "",
    componentOhRepairOrg: "",
    aircraftUtilisation: {
      hours: "",
      cycles: "",
      landings: "",
      total: "",
    },
    engineComponentUtilisation: {
      hours: "",
      cycles: "",
      landings: "",
      total: "",
      sinceOhRepair: "",
      sinceInspection: "",
    },
    reportKind: "",
    investigationStatus: "",
    flightDataRecordHeld: "",
    manufacturerAdvised: "",
    furtherActionRequiredBy: "",
    divisionFax: "",
    reporterName: currentUser?.displayName ?? "",
    reporterPosition: "",
    employerName: currentUser?.orgName ?? "",
    signature: currentUser?.displayName ?? "",
    reportDate: "",
  };
}
