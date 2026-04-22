import { useEffect, useState } from "react";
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
  { username: "sms.admin", label: "安全管理员", description: "查看报告中心，完成初审、责任部门分派和最终安全验证。" },
  { username: "cargo.supervisor", label: "整改责任人", description: "提交整改计划、整改结果，并查看我的报告和我的待办。" },
  { username: "cargo.contact", label: "部门接口人", description: "接收任务，执行部门内部分发并协调后续处理。" },
  { username: "cargo.manager", label: "部门负责人", description: "审批整改计划和完工结果，推动闭环继续流转。" },
];

const inputClass =
  "border-slate-200 bg-white/90 ring-offset-background placeholder:text-slate-400 focus-visible:ring-slate-300 flex h-12 w-full rounded-2xl border px-3 py-2 text-sm shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

function IntroCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-white/70 bg-white/70 p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)] backdrop-blur">
      <p className="text-sm font-semibold tracking-wide text-slate-900">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

export function LoginPage({ onLoggedIn }: LoginPageProps) {
  const [username, setUsername] = useState("sms.admin");
  const [password, setPassword] = useState("Sms@123456");
  const [authCode, setAuthCode] = useState("mock:dt_sms_admin");
  const [dingTalkOptions, setDingTalkOptions] = useState<DingTalkLoginOptions | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dingTalkSubmitting, setDingTalkSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    smsApi
      .getDingTalkLoginOptions()
      .then((result) => {
        if (cancelled) {
          return;
        }
        setDingTalkOptions(result);
        if (result.mockEnabled && result.mockAccounts[0]?.authCode) {
          setAuthCode(result.mockAccounts[0].authCode);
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
    <div className="min-h-screen bg-[linear-gradient(180deg,#f3ede4_0%,#eef4f2_52%,#f8fafc_100%)] px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-7xl">
        <div className="grid min-h-[calc(100vh-4rem)] items-stretch gap-6 xl:grid-cols-[1.08fr_0.92fr]">
          <section className="relative overflow-hidden rounded-[2.25rem] border border-white/70 bg-[radial-gradient(circle_at_top_left,rgba(153,196,182,0.28),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(234,179,8,0.14),transparent_28%),linear-gradient(145deg,rgba(255,255,255,0.94),rgba(247,250,251,0.92))] p-6 shadow-[0_30px_90px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
            <div className="absolute -right-20 top-10 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.18),transparent_68%)]" />
            <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.12),transparent_70%)]" />

            <div className="relative flex h-full flex-col justify-between gap-10">
              <div className="space-y-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-300/70 bg-white/75 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur">
                  <ShieldAlert className="size-4" />
                  SMS 一期系统入口
                </div>

                <div className="max-w-2xl space-y-5">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Safety Management System</p>
                    <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">
                      一期统一入口
                      <br />
                      报告、整改、验证一体联调
                    </h1>
                  </div>
                  <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                    当前已覆盖报告提交、部门流转、双审批整改闭环和安全验证。页面同时保留本地账号登录与钉钉登录入口，便于开发联调、演示和后续真实业务切换。
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <IntroCard title="本地账号登录" description="用于开发、自测、联调和回归验证，不依赖外部钉钉环境即可进入系统。" />
                  <IntroCard title="钉钉登录预留" description="当前支持 Mock 联调，后续可平滑切换为真实钉钉登录和组织身份映射。" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-3xl border border-white/80 bg-white/80 p-5 shadow-sm">
                  <p className="text-3xl font-semibold tracking-tight">3</p>
                  <p className="mt-2 text-sm text-slate-600">类报告入口</p>
                </div>
                <div className="rounded-3xl border border-white/80 bg-white/80 p-5 shadow-sm">
                  <p className="text-3xl font-semibold tracking-tight">5</p>
                  <p className="mt-2 text-sm text-slate-600">个父菜单</p>
                </div>
                <div className="rounded-3xl border border-white/80 bg-white/80 p-5 shadow-sm">
                  <p className="text-3xl font-semibold tracking-tight">2</p>
                  <p className="mt-2 text-sm text-slate-600">次核心审批</p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-6">
            <Card className="rounded-[2.25rem] border-white/75 bg-white/92 shadow-[0_30px_90px_rgba(15,23,42,0.08)]">
              <CardHeader className="space-y-3 pb-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  <LogIn className="size-3.5" />
                  系统登录
                </div>
                <div className="space-y-2">
                  <CardTitle className="text-2xl tracking-tight">进入一期系统</CardTitle>
                  <CardDescription className="text-sm leading-6 text-slate-600">
                    本地账号登录继续作为开发、测试和演示入口保留。后续真实业务用户可逐步切换到钉钉登录。
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">用户名</label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input className={`${inputClass} pl-11`} value={username} onChange={(event) => setUsername(event.target.value)} placeholder="请输入用户名" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">密码</label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className={`${inputClass} pl-11`}
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="默认演示密码为 Sms@123456"
                    />
                  </div>
                </div>

                {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div> : null}

                <Button className="h-12 w-full rounded-2xl bg-slate-900 text-white hover:bg-slate-800" onClick={() => void handleLogin()} disabled={submitting}>
                  <LogIn className="size-4" />
                  {submitting ? "登录中..." : "进入系统"}
                </Button>

                <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                  <p className="text-sm font-semibold text-slate-900">演示账号</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">点击下方角色卡片，可快速切换本地联调身份。</p>
                  <div className="mt-4 grid gap-3">
                    {demoAccounts.map((account) => {
                      const active = username === account.username;
                      return (
                        <button
                          key={account.username}
                          type="button"
                          onClick={() => {
                            setUsername(account.username);
                            setPassword("Sms@123456");
                          }}
                          className={`rounded-3xl border px-4 py-4 text-left transition ${
                            active ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">{account.label}</p>
                              <p className={`mt-1 text-xs ${active ? "text-slate-300" : "text-slate-500"}`}>{account.username}</p>
                            </div>
                            <ArrowRight className={`size-4 shrink-0 ${active ? "text-slate-300" : "text-slate-400"}`} />
                          </div>
                          <p className={`mt-2 text-sm leading-6 ${active ? "text-slate-200" : "text-slate-600"}`}>{account.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[2.25rem] border-white/75 bg-[linear-gradient(160deg,rgba(255,255,255,0.96),rgba(245,248,250,0.94))] shadow-[0_30px_90px_rgba(15,23,42,0.06)]">
              <CardHeader className="pb-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  <Smartphone className="size-3.5" />
                  钉钉登录
                </div>
                <CardTitle className="text-xl tracking-tight">钉钉入口已预留</CardTitle>
                <CardDescription className="leading-6 text-slate-600">
                  当前版本先打通钉钉用户映射、登录会话和 Mock 联调开关，不涉及待办与消息推送。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4 text-sm leading-6 text-slate-700">
                  <p>登录开关：{dingTalkOptions?.enabled ? "已启用" : "未启用"}</p>
                  <p>Mock 模式：{dingTalkOptions?.mockEnabled ? "已开启" : "未开启"}</p>
                  <p>AppKey 配置：{dingTalkOptions?.appKeyConfigured ? "已配置" : "未配置"}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">钉钉授权码</label>
                  <div className="relative">
                    <Smartphone className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className={`${inputClass} pl-11`}
                      value={authCode}
                      onChange={(event) => setAuthCode(event.target.value)}
                      placeholder={dingTalkOptions?.mockEnabled ? "例如 mock:dt_sms_admin" : "等待真实钉钉接入"}
                    />
                  </div>
                </div>

                <Button
                  className="h-12 w-full rounded-2xl border-slate-300 bg-white hover:bg-slate-50"
                  variant="outline"
                  onClick={() => void handleDingTalkLogin()}
                  disabled={dingTalkSubmitting || !dingTalkOptions?.enabled}
                >
                  <Smartphone className="size-4" />
                  {dingTalkSubmitting ? "登录中..." : dingTalkOptions?.mockEnabled ? "使用钉钉 Mock 登录" : "使用钉钉登录"}
                </Button>

                {dingTalkOptions?.mockAccounts.length ? (
                  <div className="rounded-3xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-900">Mock 钉钉账号</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">点击可快速填入授权码，用于联调用户映射和登录流程。</p>
                    <div className="mt-4 grid gap-3">
                      {dingTalkOptions.mockAccounts.map((account) => (
                        <button
                          key={account.authCode}
                          type="button"
                          onClick={() => setAuthCode(account.authCode)}
                          className={`rounded-3xl border px-4 py-4 text-left transition ${
                            authCode === account.authCode ? "border-slate-900 bg-slate-900 text-white shadow-sm" : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">{account.displayName}</p>
                              <p className={`mt-1 text-xs ${authCode === account.authCode ? "text-slate-300" : "text-slate-500"}`}>{account.username}</p>
                            </div>
                            <span className={`text-xs ${authCode === account.authCode ? "text-slate-300" : "text-slate-500"}`}>{account.dingtalkUserId}</span>
                          </div>
                          <p className={`mt-2 break-all text-sm leading-6 ${authCode === account.authCode ? "text-slate-200" : "text-slate-600"}`}>{account.authCode}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-3xl border border-amber-200/70 bg-amber-50/70 p-4 text-sm leading-6 text-slate-700">
                  当前阶段只覆盖钉钉登录入口、用户映射表和 Mock 开关。组织同步、消息通知和待办能力后续再继续接入。
                </div>

                <Button
                  className="h-12 w-full rounded-2xl border-slate-300 bg-white hover:bg-slate-50"
                  variant="outline"
                  onClick={() => (window.location.hash = "#/public/anonymous-report")}
                >
                  开始匿名报告
                  <ArrowRight className="size-4" />
                </Button>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
