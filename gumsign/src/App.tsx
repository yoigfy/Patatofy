import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { CertificatesProvider } from './context/CertificatesContext';
import { ToastProvider } from './context/ToastContext';
import Certificates from './pages/Certificates';
import Checker from './pages/Checker';
import Cracker from './pages/Cracker';
import NotFound from './pages/NotFound';
import Overview from './pages/Overview';
import Profiles from './pages/Profiles';
import SignIn from './pages/SignIn';
import Signer from './pages/Signer';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CertificatesProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Overview />} />
              <Route path="certificates" element={<Certificates />} />
              <Route path="signin" element={<SignIn />} />
              <Route path="signer" element={<Signer />} />
              <Route path="checker" element={<Checker />} />
              <Route path="cracker" element={<Cracker />} />
              <Route path="profiles" element={<Profiles />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </CertificatesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
