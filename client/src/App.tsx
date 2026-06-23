import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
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
import FaceEngine from "./pages/FaceEngine";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/users" component={Users} />
      <Route path="/faces" component={Faces} />
      <Route path="/devices" component={Devices} />
      <Route path="/permissions" component={Permissions} />
      <Route path="/verify" component={Verify} />
      <Route path="/logs" component={Logs} />
      <Route path="/reports" component={Reports} />
      <Route path="/audit" component={AuditPage} />
      <Route path="/face-engine" component={FaceEngine} />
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
