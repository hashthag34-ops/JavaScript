"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Layout from "@/component/admin/Layout";
import '@/css/style.css';

export default function Statistiques() {
  const [data, setData] = useState([]);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Charger les stats depuis l'API
    const fetchData = async () => {
      try {
        const res = await fetch("/api/statistique");
        const stats = await res.json();
        setData(stats);
      } catch (error) {
        console.error("Erreur lors du chargement des statistiques:", error);
      }
    };
    fetchData();

    // Vérifier si mobile
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768); // seuil tablette
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <Layout>
      <div className="p-8">
        <h2 className="text-2xl font-bold mb-6">Statistiques des étudiants et enseignants</h2>

        {!isMobile ? (
          // ✅ Vue Desktop → Diagramme
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nom" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="nombre" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          // ✅ Vue Mobile → Cards
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.map((item, index) => (
              <div
                key={index}
                className="bg-white shadow-md rounded-xl p-4 border flex flex-col items-center text-center"
              >
                <h3 className="text-lg font-semibold text-gray-700">{item.nom}</h3>
                <p className="text-2xl font-bold text-blue-600">{item.nombre}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
