"use client";

import { useState, useEffect } from "react";
import axios from "axios";

export default function DebugPage() {
  const [magnets, setMagnets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMagnets = async () => {
      try {
        const response = await axios.get("/api/debug/magnets");
        setMagnets(response.data.magnets);
      } catch (error) {
        console.error("Error fetching magnets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMagnets();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Debug: All Magnets</h1>
      <div className="space-y-4">
        {magnets.map((magnet) => (
          <div key={magnet.id} className="border p-4 rounded">
            <h3 className="font-bold">{magnet.name}</h3>
            <p>ID: {magnet.id}</p>
            <p>Published: {magnet.published ? "Yes" : "No"}</p>
            <p>User ID: {magnet.userId}</p>
            <p>User: {magnet.user?.name || magnet.user?.email}</p>
            <p>Created: {new Date(magnet.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
} 