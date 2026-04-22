import type { SmsPermission } from "@/lib/sms-access";
import type { CurrentUser } from "@/lib/sms-types";
import { HomeArchitectureCard } from "@/components/home/HomeArchitectureCard";
import { HomeExtensionCards } from "@/components/home/HomeExtensionCards";
import { HomePrimaryCards } from "@/components/home/HomePrimaryCards";
import { HomeStatsSection } from "@/components/home/HomeStatsSection";

interface DashboardPageProps {
  currentUser: CurrentUser | null;
  currentUserError: string;
  permissions: Set<SmsPermission>;
}

export function DashboardPage({ currentUser, currentUserError, permissions }: DashboardPageProps) {
  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <HomeStatsSection />
      <HomePrimaryCards currentUser={currentUser} currentUserError={currentUserError} permissions={permissions} />
      <HomeExtensionCards />
      <HomeArchitectureCard />
    </div>
  );
}
