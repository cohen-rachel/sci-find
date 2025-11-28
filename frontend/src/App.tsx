import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { DataCollectionPage } from "@/pages/DataCollectionPage";
import { GroupOverviewPage } from "@/pages/GroupOverviewPage";
import { ProfilesPage } from "@/pages/ProfilesPage";
import { ComparisonPage } from "@/pages/ComparisonPage";
import { SettingsPage } from "@/pages/SettingsPage";

const App = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/collect" replace />} />
        <Route path="/collect" element={<DataCollectionPage />} />
        <Route path="/overview" element={<GroupOverviewPage />} />
        <Route path="/profiles" element={<ProfilesPage />} />
        <Route path="/comparison" element={<ComparisonPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/collect" replace />} />
      </Route>
    </Routes>
  );
};

export default App;

