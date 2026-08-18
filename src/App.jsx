import { AuthProvider } from "./context/AuthContext.jsx";
import { AppProvider } from "./context/AppContext.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";

/**
 * ResQRoute — application root.
 * AuthProvider: session / JWT / role.
 * AppProvider: connectivity, low-internet mode, toasts, notification badge.
 */
export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </AuthProvider>
  );
}
