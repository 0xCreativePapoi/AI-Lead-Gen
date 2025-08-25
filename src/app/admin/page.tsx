import { redirect } from 'next/navigation';

export default function AdminPage() {
  // Redirect to the admin dashboard to avoid route group build issues
  redirect('/admin-dashboard');
} 