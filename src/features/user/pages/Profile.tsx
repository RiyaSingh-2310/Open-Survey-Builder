import React from 'react';
import { Navigate } from 'react-router-dom';

/** Legacy /profile route: account settings now live on the dedicated /settings page. */
const Profile = () => <Navigate to="/settings" replace />;

export default Profile;
