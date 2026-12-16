import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../context/AuthContext';
import Loader from '../components/Loader';

// Automatically redirects each authenticated role to its dedicated dashboard
const Dashboard = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <Loader />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

export default Dashboard;
