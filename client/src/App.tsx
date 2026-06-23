import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import Users from "./pages/Users";
import Faces from "./pages/Faces";
import Devices from "./pages/Devices";
import Permissions from "./pages/Permissions";
import Verify from "./pages/Verify";
import Logs from "./pages/Logs";
import Dashboard from "./pages/Dashboard";
import Reports from "./pages/Reports";
import AuditPage from "./pages/Audit";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard">
        <DashboardLayout>
          <Dashboard />
        </DashboardLayout>
      </Route>
      <Route path="/users">
        <DashboardLayout>
          <Users />
        </DashboardLayout>
      </Route>
      <Route path="/faces">
        <DashboardLayout>
          <Faces />
        </DashboardLayout>
      </Route>
      <Route path="/devices">
        <DashboardLayout>
          <Devices />
        </DashboardLayout>
      </Route>
      <Route path="/permissions">
        <DashboardLayout>
          <Permissions />
        </DashboardLayout>
      </Route>
      <Route path="/verify">
        <DashboardLayout>
          <Verify />
        </DashboardLayout>
      </Route>
      <Route path="/logs">
        <DashboardLayout>
          <Logs />
        </DashboardLayout>
      </Route>
      <Route path="/reports">
        <DashboardLayout>
          <Reports />
        </DashboardLayout>
      </Route>
      <Route path="/audit">
        <DashboardLayout>
          <AuditPage />
        </DashboardLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
