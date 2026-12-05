import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AOS from "aos";
import "aos/dist/aos.css";
import "./index.css";
import Layout from "./components/Layout";
import Overview from "./pages/Overview";
import Modelling from "./pages/Modelling";
import Dashboard from "./pages/Dashboard";

// Animasi muncul saat di-scroll, cukup sekali per elemen (once: true)
AOS.init({ once: true, duration: 600, easing: "ease-out-cubic", offset: 40 });

const qc = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="modelling" element={<Modelling />} />
            <Route path="dashboard" element={<Dashboard />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
