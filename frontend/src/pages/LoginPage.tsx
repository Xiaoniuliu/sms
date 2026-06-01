import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, KeyRound, LogIn, ShieldAlert, Smartphone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { setStoredAuthSession } from "@/lib/auth-storage";
import { smsApi } from "@/lib/sms-api";
import type { DingTalkLoginOptions } from "@/lib/sms-types";

interface LoginPageProps {
  onLoggedIn: (username: string) => void;
}

const demoAccounts = [
  { username: "sms.admin", label: "信息管理员", description: "初审报告、分派责任部门，并可查看提交人身份信息。" },
  { username: "cargo.contact", label: "系统接口人", description: "接收部门任务、判断责任归属、内部分派责任人。" },
  { username: "cargo.supervisor", label: "报告提交人 / 普通责任人", description: "提交报告，并负责整改计划、整改结果和证据提交。" },
  { username: "cargo.officelead", label: "处室负责人", description: "审批整改计划和完工结果。" },
  { username: "safety.officelead", label: "安全处室负责人", description: "审批整改计划，并在再认证通过后做关闭前审批。" },
  { username: "cargo.manager", label: "系统负责人", description: "审批系统责任判断后的整改闭环。" },
  { username: "safety.contact", label: "安全系统接口人", description: "分发指派安全审计员。" },
  { username: "safety.auditor", label: "安全审计员", description: "执行整改完成后的专业再认证。" },
  { username: "safety.owner", label: "安全系统负责人", description: "安全处室负责人关闭前审批后执行最终关闭审批。" },
];

const lightColorSchemeStyle: CSSProperties = { colorScheme: "light" };
const primaryActionStyle: CSSProperties = {
  backgroundColor: "#111827",
  borderColor: "#111827",
  color: "#ffffff",
  WebkitTextFillColor: "#ffffff",
  colorScheme: "light",
};

const inputClass =
  "border-slate-200 bg-white placeholder:text-slate-400 focus-visible:ring-slate-300 flex h-11 w-full rounded-xl border px-3 py-2 text-sm shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export function LoginPage({ onLoggedIn }: LoginPageProps) {
  const [username, setUsername] = useState("sms.admin");
  const [password, setPassword] = useState("admin123");
  const [authCode, setAuthCode] = useState("");
  const [dingTalkOptions, setDingTalkOptions] = useState<DingTalkLoginOptions | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dingTalkSubmitting, setDingTalkSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    smsApi
      .getDingTalkLoginOptions()
      .then((result) => {
        if (!cancelled) {
          setDingTalkOptions(result);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDingTalkOptions({
            enabled: false,
            mockEnabled: false,
            appKeyConfigured: false,
            mockPrefix: "mock:",
            mockAccounts: [],
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function completeLogin(session: { username: string; token: string }) {
    setStoredAuthSession({
      username: session.username,
      token: session.token,
    });
    onLoggedIn(session.username);
  }

  async function handleLogin() {
    if (!username.trim()) {
      setError("请输入用户名。");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const session = await smsApi.login({
        username: username.trim(),
        password,
      });
      completeLogin(session);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "登录失败，请稍后重试。");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDingTalkLogin() {
    if (!authCode.trim()) {
      setError("请输入钉钉授权码。");
      return;
    }

    setDingTalkSubmitting(true);
    setError("");
    try {
      const session = await smsApi.dingTalkLogin({ authCode: authCode.trim() });
      completeLogin(session);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "钉钉登录失败，请稍后重试。");
    } finally {
      setDingTalkSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900" style={lightColorSchemeStyle}>
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-6 lg:grid-cols-[1fr_440px]">
        <section className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
            <ShieldAlert className="size-4" />
            SMS 一期系统入口
          </div>
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Safety Management System</p>
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">
              报告、整改、验证统一流转
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600">
              当前用于本地联调、演示和人工点击验收。系统保留九个登录身份，覆盖十个业务角色，其中安全系统负责人负责最终关闭审批。
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-3xl font-semibold tracking-tight">3</p>
              <p className="mt-2 text-sm text-slate-600">类报告入口</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-3xl font-semibold tracking-tight">9</p>
              <p className="mt-2 text-sm text-slate-600">个登录身份</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-3xl font-semibold tracking-tight">10</p>
              <p className="mt-2 text-sm text-slate-600">个业务角色</p>
            </div>
          </div>
        </section>

        <section className="grid gap-4">
          <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="space-y-2 pb-4">
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                <LogIn className="size-3.5" />
                系统登录
              </div>
              <CardTitle className="text-2xl tracking-tight">进入一期系统</CardTitle>
              <CardDescription className="text-sm leading-6 text-slate-600">演示账号默认密码为 admin123。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>用户名</span>
                <span className="relative block">
                  <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input className={`${inputClass} pl-10`} value={username} onChange={(event) => setUsername(event.target.value)} />
                </span>
              </label>

              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>密码</span>
                <span className="relative block">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input className={`${inputClass} pl-10`} type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
                </span>
              </label>

              {error ? <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div> : null}

              <Button className="h-11 w-full rounded-xl border text-white shadow-sm" style={primaryActionStyle} onClick={() => void handleLogin()} disabled={submitting}>
                <LogIn className="size-4" />
                {submitting ? "登录中..." : "进入系统"}
              </Button>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-900">演示账号</p>
                <div className="mt-3 grid max-h-[360px] gap-2 overflow-auto pr-1">
                  {demoAccounts.map((account) => {
                    const active = username === account.username;
                    return (
                      <button
                        key={account.username}
                        type="button"
                        onClick={() => {
                          setUsername(account.username);
                          setPassword("admin123");
                        }}
                        className={`rounded-xl border px-3 py-3 text-left transition ${
                          active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-900 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">{account.label}</p>
                            <p className={`mt-1 text-xs ${active ? "text-slate-200" : "text-slate-500"}`}>{account.username}</p>
                          </div>
                          <ArrowRight className={`size-4 shrink-0 ${active ? "text-slate-200" : "text-slate-400"}`} />
                        </div>
                        <p className={`mt-2 text-sm leading-5 ${active ? "text-slate-200" : "text-slate-600"}`}>{account.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
            <CardHeader className="pb-3">
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                <Smartphone className="size-3.5" />
                钉钉登录
              </div>
              <CardTitle className="text-xl tracking-tight">钉钉入口</CardTitle>
              <CardDescription className="leading-6 text-slate-600">当前支持配置状态查看和 Mock 联调。</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                <p>登录开关：{dingTalkOptions?.enabled ? "已启用" : "未启用"}</p>
                <p>Mock 模式：{dingTalkOptions?.mockEnabled ? "已开启" : "未开启"}</p>
                <p>AppKey 配置：{dingTalkOptions?.appKeyConfigured ? "已配置" : "未配置"}</p>
              </div>
              <label className="block space-y-2 text-sm font-medium text-slate-700">
                <span>钉钉授权码</span>
                <span className="relative block">
                  <Smartphone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    className={`${inputClass} pl-10`}
                    value={authCode}
                    onChange={(event) => setAuthCode(event.target.value)}
                    placeholder={dingTalkOptions?.mockEnabled ? "例如 mock:dt_sms_admin" : "等待真实钉钉接入"}
                  />
                </span>
              </label>
              <Button className="h-11 w-full rounded-xl border-slate-300 bg-white hover:bg-slate-50" variant="outline" onClick={() => void handleDingTalkLogin()} disabled={dingTalkSubmitting || !dingTalkOptions?.enabled}>
                <Smartphone className="size-4" />
                {dingTalkSubmitting ? "登录中..." : dingTalkOptions?.mockEnabled ? "使用钉钉 Mock 登录" : "使用钉钉登录"}
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
