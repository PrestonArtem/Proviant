import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Kitchen from "./pages/Kitchen";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import ProfilePage from "./pages/Profile";
import Participants from "./pages/Participants";
import ReportsAnalytics from "./pages/ReportsAnalytics"; // Импортируем ReportsAnalytics
import { SessionProvider } from "./components/SessionProvider";
import AuthenticatedLayout from "./components/AuthenticatedLayout";
import { ThemeProvider } from "next-themes";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
          <SessionProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<AuthenticatedLayout />}>
                <Route path="/" element={<Kitchen />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/participants" element={<Participants />} />
                <Route path="/reports" element={<ReportsAnalytics />} /> {/* Новый маршрут */}
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </SessionProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;