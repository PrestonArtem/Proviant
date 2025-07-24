import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Kitchen from "./pages/Kitchen";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import ProfilePage from "./pages/Profile";
import Participants from "./pages/Participants"; // Импортируем Participants
import { SessionProvider } from "./components/SessionProvider";
import AuthenticatedLayout from "./components/AuthenticatedLayout";
import { ThemeProvider } from "next-themes"; // Импортируем ThemeProvider

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem> {/* Оборачиваем приложение в ThemeProvider */}
      <TooltipProvider>
        {/* Удален Toaster из shadcn/ui, так как используется Sonner */}
        <Sonner />
        <BrowserRouter>
          <SessionProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              {/* Защищенные маршруты, обернутые AuthenticatedLayout */}
              <Route element={<AuthenticatedLayout />}>
                <Route path="/" element={<Kitchen />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/participants" element={<Participants />} /> {/* Новый маршрут */}
              </Route>
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </SessionProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;