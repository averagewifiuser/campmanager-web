import { type ComponentType, Suspense, lazy } from "react"
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom"
import { CampLayout, Only } from "./components/layout/CampLayout"
import { ManagersOnly, OrgLayout } from "./components/layout/OrgLayout"
import { Loading } from "./components/ui/kit"
import { campPath, firstPage } from "./lib/access"
import { useAuth, useUser } from "./lib/auth"

/** Each page is its own download, so a camper's phone never fetches the staff pages. */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(async () => ({ default: (await load())[name] }))

const SignInPage = page(() => import("./pages/account/SignInPage"), "SignInPage")
const AccountPage = page(() => import("./pages/account/AccountPage"), "AccountPage")

const RegisterPage = page(() => import("./pages/public/RegisterPage"), "RegisterPage")
const FindMinePage = page(() => import("./pages/public/FindMinePage"), "FindMinePage")
const MyRegistrationPage = page(() => import("./pages/public/MyRegistrationPage"), "MyRegistrationPage")
const EditMinePage = page(() => import("./pages/public/EditMinePage"), "EditMinePage")
const PublicProgramPage = page(() => import("./pages/public/PublicProgramPage"), "PublicProgramPage")

const CampsPage = page(() => import("./pages/org/CampsPage"), "CampsPage")
const NewCampPage = page(() => import("./pages/org/NewCampPage"), "NewCampPage")
const ChurchesPage = page(() => import("./pages/org/ChurchesPage"), "ChurchesPage")
const TeamPage = page(() => import("./pages/org/TeamPage"), "TeamPage")
const SettingsPage = page(() => import("./pages/org/SettingsPage"), "SettingsPage")

const OverviewPage = page(() => import("./pages/camp/OverviewPage"), "OverviewPage")
const PeoplePage = page(() => import("./pages/camp/PeoplePage"), "PeoplePage")
const ByChurchPage = page(() => import("./pages/camp/ByChurchPage"), "ByChurchPage")
const ChurchPage = page(() => import("./pages/camp/ChurchPage"), "ChurchPage")
const DeskPage = page(() => import("./pages/camp/DeskPage"), "DeskPage")
const GroupsPage = page(() => import("./pages/camp/GroupsPage"), "GroupsPage")
const WaitlistPage = page(() => import("./pages/camp/WaitlistPage"), "WaitlistPage")
const CamperPage = page(() => import("./pages/camp/CamperPage"), "CamperPage")
const CamperFormPage = page(() => import("./pages/camp/CamperFormPage"), "CamperFormPage")
const RoomsPage = page(() => import("./pages/camp/RoomsPage"), "RoomsPage")
const AssignRoomsPage = page(() => import("./pages/camp/AssignRoomsPage"), "AssignRoomsPage")
const MealsPage = page(() => import("./pages/camp/MealsPage"), "MealsPage")
const ServePage = page(() => import("./pages/camp/ServePage"), "ServePage")
const PaymentsPage = page(() => import("./pages/camp/PaymentsPage"), "PaymentsPage")
const RecordPaymentPage = page(() => import("./pages/camp/RecordPaymentPage"), "RecordPaymentPage")
const LedgerPage = page(() => import("./pages/camp/LedgerPage"), "LedgerPage")
const PledgesPage = page(() => import("./pages/camp/PledgesPage"), "PledgesPage")
const ShopPage = page(() => import("./pages/camp/ShopPage"), "ShopPage")
const StockPage = page(() => import("./pages/camp/StockPage"), "StockPage")
const ProgramPage = page(() => import("./pages/camp/ProgramPage"), "ProgramPage")
const CampDetailsPage = page(() => import("./pages/camp/CampDetailsPage"), "CampDetailsPage")
const CategoriesPage = page(() => import("./pages/camp/CategoriesPage"), "CategoriesPage")
const QuestionsPage = page(() => import("./pages/camp/QuestionsPage"), "QuestionsPage")
const LinksPage = page(() => import("./pages/camp/LinksPage"), "LinksPage")
const ReportPage = page(() => import("./pages/camp/ReportPage"), "ReportPage")

function Screen() {
  return <div className="p-7"><Loading /></div>
}

function SignedIn() {
  const { user, isLoading } = useAuth()
  const { pathname, search } = useLocation()
  if (isLoading) return <Screen />
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname + search }} />
}

/** Someone who works in one camp goes straight to it. */
function Home() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <Screen />
  return <Navigate to={user ? "/home" : "/camper-verification"} replace />
}

function StaffHome() {
  const { camps } = useUser()
  return <Navigate to={camps.length === 1 ? firstPage(camps[0]) : "/camps"} replace />
}

/** Addresses from before the redesign, which people have bookmarked or been sent. */
const MOVED: Record<string, string> = {
  edit: "setup", manage: "setup", "manage/registration-links": "setup/links", "manage/custom-fields": "setup/questions",
  "manage/categories": "setup/categories", financials: "ledger", inventory: "shop/stock", purchases: "shop",
  "room-allocations": "rooms/assign", food: "meals", "food-allocations": "meals",
}

function Moved({ to }: { to: string }) {
  const { campId = "" } = useParams()
  return <Navigate to={campPath(campId, to)} replace />
}

function OldRegisterLink() {
  const { campId } = useParams()
  return <Navigate to={`/register/${campId}`} replace />
}

const campPages = (
  <Route path="/camps/:campId" element={<CampLayout />}>
    <Route index element={<OverviewPage />} />
    <Route path="program" element={<ProgramPage />} />
    <Route element={<Only needs={["registrations"]} />}>
      <Route path="people" element={<PeoplePage />} />
      <Route path="people/waitlist" element={<WaitlistPage />} />
      <Route path="people/new" element={<CamperFormPage />} />
      <Route path="people/:camperId/edit" element={<CamperFormPage />} />
    </Route>
    <Route element={<Only needs={["registrations", "check_in"]} />}>
      <Route path="people/desk" element={<DeskPage />} />
      <Route path="people/churches" element={<ByChurchPage />} />
      <Route path="people/churches/:churchId" element={<ChurchPage />} />
    </Route>
    <Route element={<Only needs={["registrations", "payments"]} />}><Route path="people/groups" element={<GroupsPage />} /></Route>
    <Route element={<Only needs={["registrations", "check_in", "payments", "pledges", "purchases", "room_allocations", "food_allocations"]} />}>
      <Route path="people/:camperId" element={<CamperPage />} />
    </Route>
    <Route element={<Only needs={["rooms", "room_allocations"]} />}><Route path="rooms" element={<RoomsPage />} /></Route>
    <Route element={<Only needs={["room_allocations"]} />}><Route path="rooms/assign" element={<AssignRoomsPage />} /></Route>
    <Route element={<Only needs={["food", "food_allocations"]} />}><Route path="meals" element={<MealsPage />} /></Route>
    <Route element={<Only needs={["food_allocations"]} />}><Route path="meals/:mealId/serve" element={<ServePage />} /></Route>
    <Route element={<Only needs={["payments"]} />}>
      <Route path="payments" element={<PaymentsPage />} />
      <Route path="payments/new" element={<RecordPaymentPage />} />
    </Route>
    <Route element={<Only needs={["financials"]} />}>
      <Route path="ledger" element={<LedgerPage />} />
      <Route path="report" element={<ReportPage />} />
    </Route>
    <Route element={<Only needs={["pledges"]} />}><Route path="pledges" element={<PledgesPage />} /></Route>
    <Route element={<Only needs={["purchases"]} />}><Route path="shop" element={<ShopPage />} /></Route>
    <Route element={<Only needs={["inventory"]} />}><Route path="shop/stock" element={<StockPage />} /></Route>
    <Route element={<Only needs="manager" />}>
      <Route path="setup" element={<CampDetailsPage />} />
      <Route path="setup/categories" element={<CategoriesPage />} />
      <Route path="setup/questions" element={<QuestionsPage />} />
      <Route path="setup/links" element={<LinksPage />} />
    </Route>
    {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Moved to={to} />} />)}
    <Route path="manage/churches" element={<Navigate to="/churches" replace />} />
    <Route path="*" element={<Moved to="" />} />
  </Route>
)

export function AppRoutes() {
  return (
    <Suspense fallback={<Screen />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<SignInPage />} />
        <Route path="/register/:door" element={<RegisterPage />} />
        <Route path="/register/:door/program" element={<PublicProgramPage />} />
        <Route path="/camps/:campId/register" element={<OldRegisterLink />} />
        <Route path="/camper-verification" element={<FindMinePage />} />
        <Route path="/my-registration" element={<MyRegistrationPage />} />
        <Route path="/my-registration/edit" element={<EditMinePage />} />
        <Route element={<SignedIn />}>
          <Route path="/home" element={<StaffHome />} />
          <Route element={<OrgLayout />}>
            <Route path="/camps" element={<CampsPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route element={<ManagersOnly />}>
              <Route path="/camps/new" element={<NewCampPage />} />
              <Route path="/churches" element={<ChurchesPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="/camps/create" element={<Navigate to="/camps/new" replace />} />
          <Route path="/dashboard" element={<Navigate to="/camps" replace />} />
          {campPages}
        </Route>
        {/* Old camper pages and the address inside emailed QR codes all start from the camper code now */}
        <Route path="*" element={<Navigate to="/camper-verification" replace />} />
      </Routes>
    </Suspense>
  )
}
