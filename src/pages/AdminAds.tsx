import { Navigate } from 'react-router';

// La régie publicitaire est désormais regroupée dans l'onglet « Bannières » de l'administration.
export default function AdminAds() {
  return <Navigate to="/admin?tab=banners" replace />;
}
