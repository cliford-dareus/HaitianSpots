import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./Pages/Landing";
import Places from "./Pages/Places";
import Place from "./Pages/Place";
import Register from "./Pages/Register";
import Login from "./Pages/Login";
import Favorites from "./Pages/Favorites";
import Profile from "./Pages/Profile";
import Layout from "./Components/Layout";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/places" element={<Places />} />
        <Route path="/place/:id" element={<Place />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
