import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index.tsx";
import Booking from "./pages/Booking.tsx";
import Cart from "./pages/Cart.tsx";
import Auth from "./pages/Auth.tsx";
import Account from "./pages/Account.tsx";
import Admin from "./pages/Admin.tsx";
import Accessibility from "./pages/Accessibility.tsx";
import NotFound from "./pages/NotFound.tsx";
import ChatBot from "./components/ChatBot";
import WhatsAppFloat from "./components/WhatsAppFloat";
import { forwardRef } from "react";

const queryClient = new QueryClient();

const App = forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/book" element={<Booking />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/account" element={<Account />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/accessibility" element={<Accessibility />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <ChatBot />
              <WhatsAppFloat />
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </div>
));

App.displayName = "App";

export default App;
